/**
 * 音響特徴抽出ユーティリティ
 * 研究論文に基づいた声質分析のための特徴量計算
 */

import Meyda, { MeydaFeaturesObject } from 'meyda';

/**
 * 発声モード（声区）
 */
export type VoiceRegistrationType = 'chest' | 'falsetto' | 'mixed' | 'unknown';

export interface VoiceRegistration {
  type: VoiceRegistrationType;
  confidence: number; // 0-1
  indicators: {
    pitchRange: 'low' | 'mid' | 'high';
    harmonicRatio: number; // 高調波比率
    spectralTilt: number; // スペクトル傾斜
  };
}

/**
 * 声質 vs 声色の分離分析
 */
export interface VoiceQualityTimbreAnalysis {
  // 声質（変更困難な固有特性）
  quality: {
    vocalTractLength: number; // 声道の長さ（フォルマントから推定）
    fundamentalCharacter: string; // 'bright' | 'dark' | 'neutral'
    innateResonance: number; // 固有の共鳴特性
  };

  // 声色（訓練可能な特性）
  timbre: {
    brightness: number; // 明るさ（0-1）
    spectralEnvelopeShape: string; // スペクトル包絡の形状
    timbreRichness: number; // 声色の豊かさ
    controllableResonance: number; // 制御可能な共鳴
  };

  // 分離スコア（声色の可変性）
  timbreFlexibility: number; // 0-1、高いほど声色を変えやすい
}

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

  // 新規追加：スペクトル包絡と帯域分析
  spectralEnvelope?: number[]; // スペクトル包絡
  timbreBand2_4kHz?: number; // 2-4kHz帯域のエネルギー（声色の決定的要素）
  brightness?: number; // 明るさスコア（0-1）

  // 発声モード
  voiceRegistration?: VoiceRegistration; // Falsetto/Chest/Mixed検出
}

export interface FeatureStatistics {
  mean: number;
  std: number;
  min: number;
  max: number;
  range: number;
}

/**
 * Meydaを使って音響特徴を抽出（強化版）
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

    // 新機能: スペクトル包絡の抽出
    const spectralEnvelope = extractSpectralEnvelope(analyser);

    // 新機能: 2-4kHz帯域のエネルギー評価（声色の決定的要素）
    const timbreBand2_4kHz = analyze2to4kHzBand(analyser, audioContext);

    // 新機能: Brightness（明るさ）スコア
    const brightness = features.spectralCentroid
      ? calculateBrightness(features.spectralCentroid, audioContext.sampleRate)
      : 0.5;

    // 新機能: 発声モード検出
    const voiceRegistration = features.spectralCentroid && features.rms
      ? detectVoiceRegistration(pitch, features.spectralCentroid, harmonicity, features.rms)
      : undefined;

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
      // 新機能
      spectralEnvelope,
      timbreBand2_4kHz,
      brightness,
      voiceRegistration,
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

/**
 * スペクトル包絡の抽出
 * 研究: スペクトル包絡は声色（Timbre）の主要決定要因
 */
export function extractSpectralEnvelope(
  analyser: AnalyserNode,
  smoothingFactor: number = 0.8
): number[] {
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  analyser.getByteFrequencyData(dataArray);

  // スムージング処理でスペクトル包絡を抽出
  const envelope: number[] = [];
  const windowSize = 5;

  for (let i = 0; i < dataArray.length; i++) {
    let sum = 0;
    let count = 0;

    for (let j = -windowSize; j <= windowSize; j++) {
      const index = i + j;
      if (index >= 0 && index < dataArray.length) {
        sum += dataArray[index];
        count++;
      }
    }

    envelope.push(sum / count);
  }

  return envelope;
}

/**
 * 2-4kHz帯域のエネルギー評価
 * 研究（Nature 2022）: この帯域が声色（Timbre）の決定的要素
 */
export function analyze2to4kHzBand(
  analyser: AnalyserNode,
  audioContext: AudioContext
): number {
  const sampleRate = audioContext.sampleRate;
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  analyser.getByteFrequencyData(dataArray);

  // 周波数ビンのインデックスを計算
  const binSize = sampleRate / (bufferLength * 2);
  const bin2kHz = Math.floor(2000 / binSize);
  const bin4kHz = Math.floor(4000 / binSize);

  // 2-4kHz帯域のエネルギーを計算
  let energy = 0;
  let count = 0;

  for (let i = bin2kHz; i <= bin4kHz && i < dataArray.length; i++) {
    energy += dataArray[i];
    count++;
  }

  // 正規化（0-1）
  return count > 0 ? (energy / count) / 255 : 0;
}

/**
 * Brightness（明るさ）スコアの計算
 * 研究: 声色の最も強い知覚的特徴の一つ
 */
export function calculateBrightness(spectralCentroid: number, sampleRate: number): number {
  // Spectral Centroidが高いほど明るい
  // サンプルレートの25%を基準に正規化（一般的には4000-6000Hz付近）
  const maxBrightness = sampleRate * 0.25;
  return Math.min(spectralCentroid / maxBrightness, 1);
}

/**
 * 発声モード（声区）の検出
 * Chest Voice（胸声）、Falsetto（裏声）、Mixed Voice（ミックス）
 */
export function detectVoiceRegistration(
  pitch: number,
  spectralCentroid: number,
  harmonicity: number,
  rms: number,
  gender: 'male' | 'female' | 'unknown' = 'unknown'
): VoiceRegistration {
  let type: VoiceRegistrationType = 'unknown';
  let confidence = 0;

  // ピッチ範囲の判定
  let pitchRange: 'low' | 'mid' | 'high';
  if (pitch < 150) {
    pitchRange = 'low';
  } else if (pitch < 250) {
    pitchRange = 'mid';
  } else {
    pitchRange = 'high';
  }

  // 高調波比率（Harmonicity）と強度（RMS）から判定
  const harmonicRatio = harmonicity;

  // スペクトル傾斜（高周波成分の減衰度）
  // Spectral Centroidが高い = 高周波成分が多い = 裏声的
  const spectralTilt = spectralCentroid / 5000; // 正規化

  // 発声モードの判定ロジック
  if (pitchRange === 'high' && harmonicRatio < 0.6 && spectralTilt > 0.5) {
    // 高ピッチ、低調波性、高周波成分多い → Falsetto（裏声）
    type = 'falsetto';
    confidence = 0.7 + (spectralTilt - 0.5) * 0.6;
  } else if (pitchRange === 'low' && harmonicRatio > 0.6 && rms > 0.3) {
    // 低ピッチ、高調波性、強い → Chest Voice（胸声）
    type = 'chest';
    confidence = 0.7 + (harmonicRatio - 0.6) * 0.75;
  } else if (pitchRange === 'mid') {
    // 中ピッチ → Mixed Voice（ミックス）の可能性
    type = 'mixed';
    confidence = 0.5 + Math.abs(harmonicRatio - 0.7) * 0.5;
  } else {
    // その他 → unknown
    type = 'unknown';
    confidence = 0.3;
  }

  // 性別を考慮した調整
  if (gender === 'male' && pitch > 250) {
    // 男性で高ピッチ → Falsettoの可能性が高い
    if (type !== 'falsetto') {
      type = 'falsetto';
      confidence = Math.min(confidence + 0.2, 1);
    }
  } else if (gender === 'female' && pitch < 150) {
    // 女性で低ピッチ → Chest Voiceの可能性が高い
    if (type !== 'chest') {
      type = 'chest';
      confidence = Math.min(confidence + 0.2, 1);
    }
  }

  return {
    type,
    confidence: Math.min(confidence, 1),
    indicators: {
      pitchRange,
      harmonicRatio,
      spectralTilt,
    },
  };
}

/**
 * 声質 vs 声色の分離分析
 * 声質: 変更困難な固有特性
 * 声色: 訓練可能な特性
 */
export function analyzeQualityVsTimbre(
  features: Partial<VoiceFeatures>,
  featureHistory: Partial<VoiceFeatures>[]
): VoiceQualityTimbreAnalysis {
  // 声道の長さを推定（フォルマントから）
  const vocalTractLength = features.f1 && features.f2
    ? 35000 / (2 * ((features.f1 + features.f2) / 2)) // 簡易推定式
    : 17.5; // 平均値（cm）

  // 固有の音色特性（変動が少ない）
  const fundamentalCharacter = features.spectralCentroid
    ? features.spectralCentroid > 2500
      ? 'bright'
      : features.spectralCentroid < 1500
      ? 'dark'
      : 'neutral'
    : 'neutral';

  // 固有の共鳴特性（フォルマント構造）
  const innateResonance = features.avgFormant
    ? features.avgFormant / 2000 // 正規化
    : 0.5;

  // 声色の明るさ（変動可能）
  const brightness = features.brightness || 0.5;

  // スペクトル包絡の形状（訓練で変更可能）
  const spectralEnvelopeShape = features.spectralEnvelope
    ? features.spectralEnvelope.length > 100
      ? 'rich'
      : features.spectralEnvelope.length > 50
      ? 'moderate'
      : 'simple'
    : 'unknown';

  // 声色の豊かさ（倍音構造の複雑さ）
  const timbreRichness = features.harmonicity || 0.5;

  // 制御可能な共鳴（フォルマントの可変性）
  let controllableResonance = 0.5;
  if (featureHistory.length > 10) {
    // フォルマントの変動幅から可変性を評価
    const f1Values = featureHistory.map(f => f.f1).filter((v): v is number => v !== undefined && v !== null);
    const f2Values = featureHistory.map(f => f.f2).filter((v): v is number => v !== undefined && v !== null);

    if (f1Values.length > 0 && f2Values.length > 0) {
      const f1Stats = calculateFeatureStatistics(f1Values);
      const f2Stats = calculateFeatureStatistics(f2Values);

      // 変動係数（CV）で可変性を評価
      const f1CV = f1Stats.mean > 0 ? f1Stats.std / f1Stats.mean : 0;
      const f2CV = f2Stats.mean > 0 ? f2Stats.std / f2Stats.mean : 0;

      controllableResonance = Math.min((f1CV + f2CV) / 2, 1);
    }
  }

  // 声色の可変性（Timbre Flexibility）
  // スペクトル特徴の変動が大きいほど、声色を変えやすい
  let timbreFlexibility = 0.5;
  if (featureHistory.length > 10) {
    const centroidValues = featureHistory
      .map(f => f.spectralCentroid)
      .filter((v): v is number => v !== undefined && v !== null);

    if (centroidValues.length > 0) {
      const centroidStats = calculateFeatureStatistics(centroidValues);
      const centroidCV = centroidStats.mean > 0 ? centroidStats.std / centroidStats.mean : 0;

      timbreFlexibility = Math.min(centroidCV * 2, 1);
    }
  }

  return {
    quality: {
      vocalTractLength,
      fundamentalCharacter,
      innateResonance,
    },
    timbre: {
      brightness,
      spectralEnvelopeShape,
      timbreRichness,
      controllableResonance,
    },
    timbreFlexibility,
  };
}
