import { useState, useEffect, useRef } from 'react';
import {
  extractAcousticFeatures,
  calculateFeatureStatistics,
  VoiceFeatures,
  FeatureStatistics,
  assessPerceptualQuality,
  PerceptualQuality,
} from '@/lib/voiceFeatures';

export interface AdvancedVoiceAnalysis {
  // リアルタイム特徴
  currentFeatures: Partial<VoiceFeatures> | null;

  // 統計情報
  pitchStats: FeatureStatistics | null;
  formantStats: {
    f1: FeatureStatistics;
    f2: FeatureStatistics;
  } | null;
  spectralStats: {
    centroid: FeatureStatistics;
    rolloff: FeatureStatistics;
  } | null;

  // 知覚的品質
  perceptualQuality: PerceptualQuality | null;

  // 分析状態
  isAnalyzing: boolean;
  sampleCount: number;
}

/**
 * 高度な音響分析フック
 * Meydaを使って複数の音響特徴をリアルタイムで抽出・分析
 */
export function useAdvancedVoiceAnalysis(
  analyser: AnalyserNode | null,
  audioContext: AudioContext | null,
  currentPitch: number | null,
  currentF1: number | null,
  currentF2: number | null,
  currentF3?: number | null,
  currentF4?: number | null
): AdvancedVoiceAnalysis {
  const [currentFeatures, setCurrentFeatures] = useState<Partial<VoiceFeatures> | null>(null);
  const [pitchStats, setPitchStats] = useState<FeatureStatistics | null>(null);
  const [formantStats, setFormantStats] = useState<{
    f1: FeatureStatistics;
    f2: FeatureStatistics;
  } | null>(null);
  const [spectralStats, setSpectralStats] = useState<{
    centroid: FeatureStatistics;
    rolloff: FeatureStatistics;
  } | null>(null);
  const [perceptualQuality, setPerceptualQuality] = useState<PerceptualQuality | null>(null);
  const [sampleCount, setSampleCount] = useState(0);

  // サンプル履歴を保持
  const samplesRef = useRef<{
    pitch: number[];
    f1: number[];
    f2: number[];
    spectralCentroid: number[];
    spectralRolloff: number[];
    features: Partial<VoiceFeatures>[];
  }>({
    pitch: [],
    f1: [],
    f2: [],
    spectralCentroid: [],
    spectralRolloff: [],
    features: [],
  });

  // リアルタイム特徴抽出（200ms間隔）
  useEffect(() => {
    if (!analyser || !audioContext || !currentPitch) {
      return;
    }

    const interval = setInterval(() => {
      const features = extractAcousticFeatures(
        audioContext,
        analyser,
        currentPitch,
        currentF1,
        currentF2,
        currentF3,
        currentF4
      );

      if (features) {
        setCurrentFeatures(features);

        // サンプル履歴に追加（最大100サンプル = 20秒分）
        const samples = samplesRef.current;

        if (features.pitch) samples.pitch.push(features.pitch);
        if (features.f1) samples.f1.push(features.f1);
        if (features.f2) samples.f2.push(features.f2);
        if (features.spectralCentroid) samples.spectralCentroid.push(features.spectralCentroid);
        if (features.spectralRolloff) samples.spectralRolloff.push(features.spectralRolloff);
        samples.features.push(features);

        // 最大100サンプルを保持
        const maxSamples = 100;
        if (samples.pitch.length > maxSamples) samples.pitch.shift();
        if (samples.f1.length > maxSamples) samples.f1.shift();
        if (samples.f2.length > maxSamples) samples.f2.shift();
        if (samples.spectralCentroid.length > maxSamples) samples.spectralCentroid.shift();
        if (samples.spectralRolloff.length > maxSamples) samples.spectralRolloff.shift();
        if (samples.features.length > maxSamples) samples.features.shift();

        setSampleCount(samples.features.length);

        // 統計情報を更新（10サンプル以上集まったら）
        if (samples.pitch.length >= 10) {
          setPitchStats(calculateFeatureStatistics(samples.pitch));
        }

        if (samples.f1.length >= 10 && samples.f2.length >= 10) {
          setFormantStats({
            f1: calculateFeatureStatistics(samples.f1),
            f2: calculateFeatureStatistics(samples.f2),
          });
        }

        if (samples.spectralCentroid.length >= 10 && samples.spectralRolloff.length >= 10) {
          setSpectralStats({
            centroid: calculateFeatureStatistics(samples.spectralCentroid),
            rolloff: calculateFeatureStatistics(samples.spectralRolloff),
          });
        }

        // 知覚的品質を評価
        setPerceptualQuality(assessPerceptualQuality(features));
      }
    }, 200); // 200ms間隔

    return () => {
      clearInterval(interval);
    };
  }, [analyser, audioContext, currentPitch, currentF1, currentF2, currentF3, currentF4]);

  // 分析状態の判定
  const isAnalyzing = sampleCount > 0;

  return {
    currentFeatures,
    pitchStats,
    formantStats,
    spectralStats,
    perceptualQuality,
    isAnalyzing,
    sampleCount,
  };
}
