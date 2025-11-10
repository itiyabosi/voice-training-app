import { useState, useEffect, useCallback, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import Meyda from 'meyda';

export type VoiceType = 'masculine' | 'feminine' | 'neutral' | null;

export interface VoiceClassification {
  type: VoiceType;
  confidence: number;
  features: {
    avgPitch: number;
    avgF1: number;
    avgF2: number;
  } | null;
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
  }>({
    pitchSamples: [],
    f1Samples: [],
    f2Samples: [],
  });

  // ルールベースの声質分類（MLモデルのフォールバック）
  const classifyByRules = useCallback(
    (avgPitch: number, avgF1: number, avgF2: number): VoiceClassification => {
      // 女性的な声の条件
      const isFemininePitch = avgPitch >= 180 && avgPitch <= 280;
      const isFeminineFormants = avgF1 >= 650 && avgF2 >= 1900;

      // 男性的な声の条件
      const isMasculinePitch = avgPitch >= 85 && avgPitch <= 180;
      const isMasculineFormants = avgF1 <= 550 && avgF2 <= 1600;

      // 分類とconfidence計算
      if (isFemininePitch && isFeminineFormants) {
        const pitchScore = Math.min((avgPitch - 180) / 100, 1);
        const f1Score = Math.min((avgF1 - 650) / 150, 1);
        const f2Score = Math.min((avgF2 - 1900) / 300, 1);
        const confidence = (pitchScore + f1Score + f2Score) / 3;

        return {
          type: 'feminine',
          confidence: Math.min(0.6 + confidence * 0.4, 1),
          features: { avgPitch, avgF1, avgF2 },
        };
      } else if (isMasculinePitch && isMasculineFormants) {
        const pitchScore = Math.min((180 - avgPitch) / 95, 1);
        const f1Score = Math.min((550 - avgF1) / 100, 1);
        const f2Score = Math.min((1600 - avgF2) / 200, 1);
        const confidence = (pitchScore + f1Score + f2Score) / 3;

        return {
          type: 'masculine',
          confidence: Math.min(0.6 + confidence * 0.4, 1),
          features: { avgPitch, avgF1, avgF2 },
        };
      } else {
        // 中性的な声
        const neutralScore =
          1 - Math.abs(avgPitch - 150) / 150 + 1 - Math.abs(avgF1 - 600) / 200;

        return {
          type: 'neutral',
          confidence: Math.min(0.5 + (neutralScore / 4) * 0.5, 1),
          features: { avgPitch, avgF1, avgF2 },
        };
      }
    },
    []
  );

  // 5秒間のサンプル収集と分類
  const startAnalysis = useCallback(() => {
    if (!analyser || !audioContext) {
      return;
    }

    setIsAnalyzing(true);
    metricsRef.current = {
      pitchSamples: [],
      f1Samples: [],
      f2Samples: [],
    };

    // 5秒間サンプリング（100ms間隔）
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
    }, 100);

    // 5秒後に分類実行
    setTimeout(() => {
      clearInterval(interval);

      const { pitchSamples, f1Samples, f2Samples } = metricsRef.current;

      if (pitchSamples.length > 0 && f1Samples.length > 0 && f2Samples.length > 0) {
        const avgPitch =
          pitchSamples.reduce((a, b) => a + b, 0) / pitchSamples.length;
        const avgF1 = f1Samples.reduce((a, b) => a + b, 0) / f1Samples.length;
        const avgF2 = f2Samples.reduce((a, b) => a + b, 0) / f2Samples.length;

        const result = classifyByRules(avgPitch, avgF1, avgF2);
        setClassification(result);
      }

      setIsAnalyzing(false);
    }, 5000);
  }, [analyser, audioContext, currentPitch, currentF1, currentF2, classifyByRules]);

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
