import { useState, useCallback, useRef } from 'react';
import {
  extractAcousticFeatures,
  calculateFeatureStatistics,
  calculatePitchVariance,
  calculateMFCCSimilarity,
  FEMININE_MFCC_REFERENCE,
  MASCULINE_MFCC_REFERENCE,
  VoiceFeatures,
} from '@/lib/voiceFeatures';

export type VoiceType = 'masculine' | 'feminine' | 'neutral' | null;

export interface VoiceClassification {
  type: VoiceType;
  confidence: number;
  features: {
    avgPitch: number;
    avgF1: number;
    avgF2: number;
    pitchVariance?: number;
    spectralCentroid?: number;
    harmonicity?: number;
  } | null;
  detailedScores?: {
    pitchScore: number;
    formantScore: number;
    spectralScore: number;
    mfccScore: number;
    prosodyScore: number;
  };
}

export function useVoiceClassification(
  analyser: AnalyserNode | null,
  audioContext: AudioContext | null,
  currentPitch: number | null,
  currentF1: number | null,
  currentF2: number | null
) {
  const [classification, setClassification] = useState<VoiceClassification>({
    type: null,
    confidence: 0,
    features: null,
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const metricsRef = useRef<{
    pitchSamples: number[];
    f1Samples: number[];
    f2Samples: number[];
    featureSamples: Partial<VoiceFeatures>[];
  }>({
    pitchSamples: [],
    f1Samples: [],
    f2Samples: [],
    featureSamples: [],
  });

  // 研究ベースの多次元声質分類
  const classifyByMultipleFeatures = useCallback(
    (
      avgPitch: number,
      avgF1: number,
      avgF2: number,
      pitchVariance: number,
      features: Partial<VoiceFeatures>[]
    ): VoiceClassification => {
      // 1. ピッチスコア（研究: F0 180Hz以上が女性的）
      let pitchScore = 0;
      if (avgPitch >= 180 && avgPitch <= 280) {
        // 女性的範囲
        pitchScore = 0.5 + Math.min((avgPitch - 180) / 100, 1) * 0.5;
      } else if (avgPitch >= 85 && avgPitch < 180) {
        // 男性的範囲
        pitchScore = -0.5 - Math.min((180 - avgPitch) / 95, 1) * 0.5;
      }

      // 2. フォルマントスコア（研究: 女性は15%高い）
      let formantScore = 0;
      const avgFormant = (avgF1 + avgF2) / 2;
      if (avgF1 >= 650 && avgF2 >= 1900) {
        // 女性的フォルマント
        formantScore = 0.5 + Math.min((avgFormant - 1275) / 500, 1) * 0.5;
      } else if (avgF1 <= 550 && avgF2 <= 1600) {
        // 男性的フォルマント
        formantScore = -0.5 - Math.min((1075 - avgFormant) / 300, 1) * 0.5;
      }

      // 3. スペクトルスコア（明るさと音色）
      let spectralScore = 0;
      if (features.length > 0) {
        const avgCentroid = features
          .filter(f => f.spectralCentroid)
          .reduce((sum, f) => sum + (f.spectralCentroid || 0), 0) / features.length;

        const avgHarmonicity = features
          .filter(f => f.harmonicity !== undefined)
          .reduce((sum, f) => sum + (f.harmonicity || 0), 0) / features.length;

        // 女性的な声は高いspectral centroid（明るい音色）
        if (avgCentroid > 2000) {
          spectralScore = Math.min((avgCentroid - 2000) / 2000, 1);
        } else if (avgCentroid < 1500) {
          spectralScore = -Math.min((1500 - avgCentroid) / 1000, 1);
        }

        // 高調波性も考慮
        spectralScore = (spectralScore + (avgHarmonicity - 0.5)) / 2;
      }

      // 4. MFCCスコア（研究: 最も効果的な特徴）
      let mfccScore = 0;
      if (features.length > 0) {
        const avgMfcc = features
          .filter(f => f.mfcc && f.mfcc.length > 0)
          .map(f => f.mfcc!)
          .reduce((acc, mfcc) => {
            return acc.map((val, i) => val + (mfcc[i] || 0));
          }, new Array(13).fill(0))
          .map(val => val / features.length);

        if (avgMfcc.length === 13) {
          const feminineSimilarity = calculateMFCCSimilarity(avgMfcc, FEMININE_MFCC_REFERENCE);
          const masculineSimilarity = calculateMFCCSimilarity(avgMfcc, MASCULINE_MFCC_REFERENCE);

          mfccScore = feminineSimilarity - masculineSimilarity;
        }
      }

      // 5. 韻律スコア（研究: 女性は20-30%広いピッチ変動）
      let prosodyScore = 0;
      if (pitchVariance > 0) {
        // 女性的: 15-25%の変動、男性的: 5-15%の変動
        if (pitchVariance >= 15 && pitchVariance <= 30) {
          prosodyScore = 0.5 + Math.min((pitchVariance - 15) / 15, 1) * 0.5;
        } else if (pitchVariance < 15) {
          prosodyScore = -0.5 - Math.min((15 - pitchVariance) / 10, 1) * 0.5;
        }
      }

      // 重み付け総合スコア（研究に基づく重要度）
      const weights = {
        pitch: 0.25,      // ピッチは最重要
        formant: 0.25,    // フォルマントも最重要
        spectral: 0.15,   // スペクトル特性
        mfcc: 0.25,       // MFCCは最も効果的
        prosody: 0.10,    // 韻律特徴
      };

      const totalScore =
        pitchScore * weights.pitch +
        formantScore * weights.formant +
        spectralScore * weights.spectral +
        mfccScore * weights.mfcc +
        prosodyScore * weights.prosody;

      // 分類判定
      let type: VoiceType;
      let confidence: number;

      if (totalScore > 0.2) {
        type = 'feminine';
        confidence = Math.min(0.5 + totalScore * 0.5, 1);
      } else if (totalScore < -0.2) {
        type = 'masculine';
        confidence = Math.min(0.5 + Math.abs(totalScore) * 0.5, 1);
      } else {
        type = 'neutral';
        confidence = Math.max(0.3, 0.7 - Math.abs(totalScore) * 2);
      }

      // スペクトル特徴の平均を計算
      const avgSpectralCentroid = features.length > 0
        ? features.reduce((sum, f) => sum + (f.spectralCentroid || 0), 0) / features.length
        : undefined;

      const avgHarmonicity = features.length > 0
        ? features.reduce((sum, f) => sum + (f.harmonicity || 0), 0) / features.length
        : undefined;

      return {
        type,
        confidence,
        features: {
          avgPitch,
          avgF1,
          avgF2,
          pitchVariance,
          spectralCentroid: avgSpectralCentroid,
          harmonicity: avgHarmonicity,
        },
        detailedScores: {
          pitchScore: Math.abs(pitchScore),
          formantScore: Math.abs(formantScore),
          spectralScore: Math.abs(spectralScore),
          mfccScore: Math.abs(mfccScore),
          prosodyScore: Math.abs(prosodyScore),
        },
      };
    },
    []
  );

  // 5秒間のサンプル収集と高度な分類
  const startAnalysis = useCallback(() => {
    if (!analyser || !audioContext) {
      return;
    }

    setIsAnalyzing(true);
    metricsRef.current = {
      pitchSamples: [],
      f1Samples: [],
      f2Samples: [],
      featureSamples: [],
    };

    // 5秒間サンプリング（100ms間隔、合計50サンプル）
    const interval = setInterval(() => {
      if (currentPitch) {
        metricsRef.current.pitchSamples.push(currentPitch);
      }
      if (currentF1) {
        metricsRef.current.f1Samples.push(currentF1);
      }
      if (currentF2) {
        metricsRef.current.f2Samples.push(currentF2);
      }

      // 高度な音響特徴を抽出
      const features = extractAcousticFeatures(
        audioContext,
        analyser,
        currentPitch,
        currentF1,
        currentF2
      );

      if (features) {
        metricsRef.current.featureSamples.push(features);
      }
    }, 100);

    // 5秒後に分類実行
    setTimeout(() => {
      clearInterval(interval);

      const { pitchSamples, f1Samples, f2Samples, featureSamples } = metricsRef.current;

      if (pitchSamples.length > 0 && f1Samples.length > 0 && f2Samples.length > 0) {
        const avgPitch = pitchSamples.reduce((a, b) => a + b, 0) / pitchSamples.length;
        const avgF1 = f1Samples.reduce((a, b) => a + b, 0) / f1Samples.length;
        const avgF2 = f2Samples.reduce((a, b) => a + b, 0) / f2Samples.length;

        // ピッチの変動幅を計算
        const pitchVariance = calculatePitchVariance(pitchSamples);

        // 多次元特徴ベースの分類を実行
        const result = classifyByMultipleFeatures(
          avgPitch,
          avgF1,
          avgF2,
          pitchVariance,
          featureSamples
        );

        setClassification(result);
      }

      setIsAnalyzing(false);
    }, 5000);
  }, [analyser, audioContext, currentPitch, currentF1, currentF2, classifyByMultipleFeatures]);

  // リセット
  const reset = useCallback(() => {
    setClassification({
      type: null,
      confidence: 0,
      features: null,
    });
  }, []);

  return {
    classification,
    isAnalyzing,
    startAnalysis,
    reset,
  };
}
