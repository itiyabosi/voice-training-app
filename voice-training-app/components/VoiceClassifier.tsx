'use client';

import React from 'react';
import { useVoiceClassification, VoiceType } from '@/hooks/useVoiceClassification';

interface VoiceClassifierProps {
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;
  currentPitch: number | null;
  currentF1: number | null;
  currentF2: number | null;
  onClassificationChange?: (classification: import('@/hooks/useVoiceClassification').VoiceClassification) => void;
}

const VOICE_TYPE_LABELS: Record<Exclude<VoiceType, null>, string> = {
  masculine: '男性的な声',
  feminine: '女性的な声',
  neutral: '中性的な声',
};

const VOICE_TYPE_COLORS: Record<Exclude<VoiceType, null>, string> = {
  masculine: 'from-blue-50 to-blue-100 border-blue-300',
  feminine: 'from-pink-50 to-pink-100 border-pink-300',
  neutral: 'from-purple-50 to-purple-100 border-purple-300',
};

const VOICE_TYPE_TEXT_COLORS: Record<Exclude<VoiceType, null>, string> = {
  masculine: 'text-blue-900',
  feminine: 'text-pink-900',
  neutral: 'text-purple-900',
};

export default function VoiceClassifier({
  analyser,
  audioContext,
  currentPitch,
  currentF1,
  currentF2,
  onClassificationChange,
}: VoiceClassifierProps) {
  const { classification, isAnalyzing, startAnalysis, reset } = useVoiceClassification(
    analyser,
    audioContext,
    currentPitch,
    currentF1,
    currentF2
  );

  // 分類結果が変わったら親コンポーネントに通知
  React.useEffect(() => {
    if (onClassificationChange) {
      onClassificationChange(classification);
    }
  }, [classification, onClassificationChange]);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">AI声質分析</h2>

      <div className="space-y-4">
        {/* 分析ボタン */}
        <div className="flex gap-3">
          <button
            onClick={startAnalysis}
            disabled={!analyser || isAnalyzing}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              !analyser || isAnalyzing
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-indigo-500 text-white hover:bg-indigo-600'
            }`}
          >
            {isAnalyzing ? '分析中... (5秒)' : '🤖 声質を分析'}
          </button>

          {classification.type && (
            <button
              onClick={reset}
              className="px-6 py-3 rounded-lg font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
            >
              リセット
            </button>
          )}
        </div>

        {/* 分析中の表示 */}
        {isAnalyzing && (
          <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="animate-spin h-5 w-5 border-2 border-yellow-600 border-t-transparent rounded-full"></div>
              <div>
                <p className="text-yellow-900 font-semibold">声を分析しています...</p>
                <p className="text-sm text-yellow-700">5秒間声を出し続けてください</p>
              </div>
            </div>
          </div>
        )}

        {/* 分類結果 */}
        {classification.type && !isAnalyzing && (
          <div
            className={`bg-gradient-to-br rounded-lg p-6 border-2 ${
              VOICE_TYPE_COLORS[classification.type]
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-2xl font-bold ${VOICE_TYPE_TEXT_COLORS[classification.type]}`}>
                {VOICE_TYPE_LABELS[classification.type]}
              </h3>
              <div className="text-right">
                <p className="text-sm text-gray-600">信頼度</p>
                <p className={`text-3xl font-bold ${VOICE_TYPE_TEXT_COLORS[classification.type]}`}>
                  {(classification.confidence * 100).toFixed(0)}%
                </p>
              </div>
            </div>

            {/* 基本特徴量表示 */}
            {classification.features && (
              <>
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-white/70 rounded p-3">
                    <p className="text-xs text-gray-600 font-semibold mb-1">平均ピッチ</p>
                    <p className="text-lg font-bold text-gray-800">
                      {classification.features.avgPitch.toFixed(1)} Hz
                    </p>
                  </div>
                  <div className="bg-white/70 rounded p-3">
                    <p className="text-xs text-gray-600 font-semibold mb-1">平均 F1</p>
                    <p className="text-lg font-bold text-gray-800">
                      {classification.features.avgF1.toFixed(0)} Hz
                    </p>
                  </div>
                  <div className="bg-white/70 rounded p-3">
                    <p className="text-xs text-gray-600 font-semibold mb-1">平均 F2</p>
                    <p className="text-lg font-bold text-gray-800">
                      {classification.features.avgF2.toFixed(0)} Hz
                    </p>
                  </div>
                </div>

                {/* 高度な音響特徴 */}
                {(classification.features.pitchVariance !== undefined ||
                  classification.features.spectralCentroid !== undefined ||
                  classification.features.harmonicity !== undefined) && (
                  <div className="grid grid-cols-3 gap-3 mt-3">
                    {classification.features.pitchVariance !== undefined && (
                      <div className="bg-white/70 rounded p-3">
                        <p className="text-xs text-gray-600 font-semibold mb-1">ピッチ変動</p>
                        <p className="text-lg font-bold text-gray-800">
                          {classification.features.pitchVariance.toFixed(1)}%
                        </p>
                        <p className="text-xs text-gray-500">
                          {classification.features.pitchVariance > 15 ? '女性的' : '男性的'}
                        </p>
                      </div>
                    )}
                    {classification.features.spectralCentroid !== undefined && (
                      <div className="bg-white/70 rounded p-3">
                        <p className="text-xs text-gray-600 font-semibold mb-1">音色の明るさ</p>
                        <p className="text-lg font-bold text-gray-800">
                          {classification.features.spectralCentroid.toFixed(0)} Hz
                        </p>
                        <p className="text-xs text-gray-500">
                          {classification.features.spectralCentroid > 2000 ? '明るい' : '暗い'}
                        </p>
                      </div>
                    )}
                    {classification.features.harmonicity !== undefined && (
                      <div className="bg-white/70 rounded p-3">
                        <p className="text-xs text-gray-600 font-semibold mb-1">声の滑らかさ</p>
                        <p className="text-lg font-bold text-gray-800">
                          {(classification.features.harmonicity * 100).toFixed(0)}%
                        </p>
                        <p className="text-xs text-gray-500">
                          {classification.features.harmonicity > 0.7 ? '滑らか' : '粗い'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* 詳細スコア（研究ベース） */}
            {classification.detailedScores && (
              <div className="mt-4 p-4 bg-white/50 rounded border border-gray-200">
                <h4 className="text-sm font-bold text-gray-800 mb-3">
                  📊 多次元分析スコア（研究ベース）
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">ピッチ分析 (25%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                          style={{ width: `${classification.detailedScores.pitchScore * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-12 text-right">
                        {(classification.detailedScores.pitchScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">フォルマント (25%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-purple-400 to-purple-600"
                          style={{ width: `${classification.detailedScores.formantScore * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-12 text-right">
                        {(classification.detailedScores.formantScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">MFCC音響特徴 (25%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-green-400 to-green-600"
                          style={{ width: `${classification.detailedScores.mfccScore * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-12 text-right">
                        {(classification.detailedScores.mfccScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">スペクトル特性 (15%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-yellow-400 to-yellow-600"
                          style={{ width: `${classification.detailedScores.spectralScore * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-12 text-right">
                        {(classification.detailedScores.spectralScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-700">韻律特徴 (10%)</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-pink-400 to-pink-600"
                          style={{ width: `${classification.detailedScores.prosodyScore * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-800 w-12 text-right">
                        {(classification.detailedScores.prosodyScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* アドバイス */}
            <div className="mt-4 p-3 bg-white/50 rounded">
              <p className="text-sm text-gray-700">
                {classification.type === 'feminine' && (
                  <>
                    <strong>女性的な声です。</strong> 現在の声質を維持しつつ、より自然な発声を心がけましょう。
                  </>
                )}
                {classification.type === 'masculine' && (
                  <>
                    <strong>男性的な声です。</strong>{' '}
                    女性的な声を目指す場合は、ピッチを180-250Hz、F2を2000Hz以上に調整してみましょう。
                  </>
                )}
                {classification.type === 'neutral' && (
                  <>
                    <strong>中性的な声です。</strong>{' '}
                    目標に応じて、ピッチやフォルマントを調整してみましょう。
                  </>
                )}
              </p>
            </div>
          </div>
        )}

        {/* 説明 */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-semibold text-gray-900 mb-2">💡 研究ベースAI声質分析について</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>• 5秒間で50サンプルを収集し、多次元的に分析</li>
            <li>• <strong>5つの音響特徴</strong>を統合評価（2024-2025年の研究論文準拠）</li>
            <li>• <strong>ピッチ・フォルマント</strong>：基本的な声の高さと声道共鳴</li>
            <li>• <strong>MFCC</strong>：音声認識で使用される高度な音響特徴（最重要）</li>
            <li>• <strong>スペクトル特性</strong>：音色の明るさ・滑らかさ・質感</li>
            <li>• <strong>韻律特徴</strong>：ピッチの変動幅（女性は20-30%広い）</li>
            <li>• すべての処理はブラウザ内で完結（プライバシー完全保護）</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
