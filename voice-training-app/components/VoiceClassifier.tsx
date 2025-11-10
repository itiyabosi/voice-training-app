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

const VOICE_TYPE_LABELS: Record<VoiceType, string> = {
  masculine: '男性的な声',
  feminine: '女性的な声',
  neutral: '中性的な声',
  null: '未分類',
};

const VOICE_TYPE_COLORS: Record<VoiceType, string> = {
  masculine: 'from-blue-50 to-blue-100 border-blue-300',
  feminine: 'from-pink-50 to-pink-100 border-pink-300',
  neutral: 'from-purple-50 to-purple-100 border-purple-300',
  null: 'from-gray-50 to-gray-100 border-gray-300',
};

const VOICE_TYPE_TEXT_COLORS: Record<VoiceType, string> = {
  masculine: 'text-blue-900',
  feminine: 'text-pink-900',
  neutral: 'text-purple-900',
  null: 'text-gray-900',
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

            {/* 特徴量表示 */}
            {classification.features && (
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
          <h4 className="font-semibold text-gray-900 mb-2">💡 AI声質分析について</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>• 5秒間の音声サンプルから声質を自動分析します</li>
            <li>• ピッチ、F1、F2フォルマントを総合的に評価</li>
            <li>• 分析結果は練習の参考にご活用ください</li>
            <li>• すべての処理はブラウザ内で完結（プライバシー保護）</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
