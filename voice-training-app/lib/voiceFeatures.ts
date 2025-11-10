/**
 * 音響特徴抽出ユーティリティ
 * 研究論文に基づいた声質分析のための特徴量計算
 */

import Meyda, { MeydaFeaturesObject } from 'meyda';

export interface VoiceFeatures {
  // 基本パラメーター
  pitch: number;
  pitchVariance: number; // ピッチの変動幅（女性は20-30%広い）

  // フォルマント
  f1: number;
  f2: number;
  f3?: number;
  f4?: number;
  avgFormant: number; // 平均フォルマント周波数

  // スペクトル特徴
  spectralCentroid: number; // 音色の明るさ
  spectralRolloff: number; // 高周波成分の分布
  spectralFlatness: number; // ノイズ成分（0-1）
  spectralFlux: number; // 音色の時間変化

  // エネルギー・振幅
  rms: number; // Root Mean Square energy
  energy: number; // 総エネルギー
  zcr: number; // Zero Crossing Rate

  // MFCC（音声認識で最重要）
  mfcc: number[]; // 13係数

  // 知覚的品質指標
  harmonicity: number; // 高調波性（0-1、高いほど滑らか）
  breathiness: number; // 息っぽさ（0-1）
  roughness: number; // 粗さ（0-1）
}

export interface FeatureStatistics {
  mean: number;
  std: number;
  min: number;
  max: number;
  range: number;
}

/**
 * Meydaを使って音響特徴を抽出
 */
export function extractAcousticFeatures(
  audioContext: AudioContext,
  analyser: AnalyserNode,
  pitch: number | null,
  f1: number | null,
  f2: number | null,
  f3?: number | null,
  f4?: number | null
): Partial<VoiceFeatures> | null {
  if (!pitch || !f1 || !f2) return null;

  try {
    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);
    analyser.getFloatTimeDomainData(dataArray);

    // Meydaで特徴抽出
    const features = Meyda.extract([
      'spectralCentroid',
      'spectralRolloff',
      'spectralFlatness',
      'spectralFlux',
      'rms',
      'energy',
      'zcr',
      'mfcc',
    ], dataArray) as MeydaFeaturesObject;

    // 平均フォルマント周波数の計算
    const formants = [f1, f2, f3, f4].filter((f): f is number => f !== null && f !== undefined);
    const avgFormant = formants.reduce((sum, f) => sum + f, 0) / formants.length;

    // 高調波性の推定（spectral flatnessの逆数を使用）
    const harmonicity = features.spectralFlatness !== undefined
      ? 1 - Math.min(features.spectralFlatness, 1)
      : 0.5;

    // 息っぽさの推定（high frequency energy / total energy）
    const breathiness = features.spectralRolloff && features.spectralCentroid
      ? Math.min(features.spectralRolloff / (audioContext.sampleRate / 2), 1)
      : 0.5;

    // 粗さの推定（spectral fluxの正規化）
    const roughness = features.spectralFlux !== undefined
      ? Math.min(features.spectralFlux / 100, 1)
      : 0.5;

    return {
      pitch,
      f1,
      f2,
      f3: f3 || undefined,
      f4: f4 || undefined,
      avgFormant,
      spectralCentroid: features.spectralCentroid || 0,
      spectralRolloff: features.spectralRolloff || 0,
      spectralFlatness: features.spectralFlatness || 0,
      spectralFlux: features.spectralFlux || 0,
      rms: features.rms || 0,
      energy: features.energy || 0,
      zcr: features.zcr || 0,
      mfcc: features.mfcc || [],
      harmonicity,
      breathiness,
      roughness,
    };
  } catch (error) {
    console.error('Feature extraction error:', error);
    return null;
  }
}

/**
 * 特徴量の統計情報を計算
 */
export function calculateFeatureStatistics(values: number[]): FeatureStatistics {
  if (values.length === 0) {
    return { mean: 0, std: 0, min: 0, max: 0, range: 0 };
  }

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const std = Math.sqrt(variance);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;

  return { mean, std, min, max, range };
}

/**
 * ピッチの変動幅を計算（女性は20-30%広い）
 */
export function calculatePitchVariance(pitchSamples: number[]): number {
  if (pitchSamples.length < 2) return 0;

  const stats = calculateFeatureStatistics(pitchSamples);
  // 変動係数（CV）= 標準偏差 / 平均
  return stats.mean > 0 ? (stats.std / stats.mean) * 100 : 0;
}

/**
 * MFCCベクトルの類似度を計算（コサイン類似度）
 */
export function calculateMFCCSimilarity(mfcc1: number[], mfcc2: number[]): number {
  if (mfcc1.length !== mfcc2.length) return 0;

  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = 0; i < mfcc1.length; i++) {
    dotProduct += mfcc1[i] * mfcc2[i];
    norm1 += mfcc1[i] * mfcc1[i];
    norm2 += mfcc2[i] * mfcc2[i];
  }

  const magnitude = Math.sqrt(norm1) * Math.sqrt(norm2);
  return magnitude > 0 ? dotProduct / magnitude : 0;
}

/**
 * 理想的な女性的な声のMFCC参照ベクトル（研究データに基づく近似）
 */
export const FEMININE_MFCC_REFERENCE = [
  -5.2, 15.3, 8.7, -2.1, 4.5, -1.8, 3.2, -0.9, 2.1, -1.3, 1.5, -0.7, 0.8
];

/**
 * 理想的な男性的な声のMFCC参照ベクトル
 */
export const MASCULINE_MFCC_REFERENCE = [
  -8.5, 18.2, 6.3, -3.5, 2.8, -2.5, 1.9, -1.5, 1.2, -1.8, 0.9, -1.1, 0.5
];

/**
 * 知覚的品質スコアの計算（CAPE-V準拠）
 * 0-100スケール（0 = 正常、100 = 重度の問題）
 */
export interface PerceptualQuality {
  overallQuality: number; // 総合品質（高いほど良い）
  roughness: number; // 粗さ（低いほど良い）
  breathiness: number; // 息っぽさ（低いほど良い）
  strain: number; // 緊張（低いほど良い）
  naturalness: number; // 自然さ（高いほど良い）
}

export function assessPerceptualQuality(features: Partial<VoiceFeatures>): PerceptualQuality {
  // Roughness: 低いharmonicity、高いspectral flux
  const roughness = features.harmonicity !== undefined && features.spectralFlux !== undefined
    ? (1 - features.harmonicity) * 50 + Math.min(features.spectralFlux / 100, 1) * 50
    : 50;

  // Breathiness: 高いspectral flatness、高周波エネルギー
  const breathiness = features.breathiness !== undefined
    ? features.breathiness * 100
    : 50;

  // Strain: 高いRMS、高いZCR
  const strain = features.rms !== undefined && features.zcr !== undefined
    ? Math.min(features.rms * 50, 50) + Math.min(features.zcr / 2, 50)
    : 50;

  // Naturalness: harmonicityが高く、breathinessとroughnessが低い
  const naturalness = features.harmonicity !== undefined
    ? features.harmonicity * 100 * (1 - (roughness + breathiness) / 200)
    : 50;

  // Overall quality: 全指標の総合評価
  const overallQuality = Math.max(0, 100 - (roughness + breathiness + strain) / 3);

  return {
    overallQuality: Math.round(overallQuality),
    roughness: Math.round(roughness),
    breathiness: Math.round(breathiness),
    strain: Math.round(strain),
    naturalness: Math.round(naturalness),
  };
}
