'use client';

import { useRef } from 'react';
import { useAudio } from '@/contexts/AudioContext';
import { usePitchDetection } from '@/hooks/usePitchDetection';
import { useFormantAnalysis } from '@/hooks/useFormantAnalysis';
import { useSpectrogram } from '@/hooks/useSpectrogram';
import { useRecording } from '@/hooks/useRecording';
import { useGoal } from '@/contexts/GoalContext';
import RecordingList from './RecordingList';
import RecordingComparison from './RecordingComparison';

export default function VoiceAnalyzer() {
  const spectrogramRef = useRef<HTMLDivElement>(null);
  const { isRecording: isMicActive, isSupported, error, startRecording: startMic, stopRecording: stopMic, analyser, audioContext, stream } = useAudio();
  const { currentGoal } = useGoal();

  // ピッチ検出
  const pitchData = usePitchDetection(analyser, audioContext);

  // フォルマント分析
  const formantData = useFormantAnalysis(analyser, audioContext);

  // スペクトログラム
  useSpectrogram(audioContext, stream, spectrogramRef);

  // 録音機能
  const {
    isRecording: isRecordingAudio,
    recordings,
    startRecording: startRecordingAudio,
    stopRecording: stopRecordingAudio,
    deleteRecording,
  } = useRecording(
    stream,
    pitchData.frequency,
    formantData.f1,
    formantData.f2,
    currentGoal?.id || null
  );

  // 目標との比較判定
  const isPitchInRange = currentGoal && pitchData.frequency
    ? pitchData.frequency >= currentGoal.targetPitch.min &&
      pitchData.frequency <= currentGoal.targetPitch.max
    : null;

  const isF1InRange = currentGoal && formantData.f1
    ? formantData.f1 >= currentGoal.targetFormants.f1.min &&
      formantData.f1 <= currentGoal.targetFormants.f1.max
    : null;

  const isF2InRange = currentGoal && formantData.f2
    ? formantData.f2 >= currentGoal.targetFormants.f2.min &&
      formantData.f2 <= currentGoal.targetFormants.f2.max
    : null;

  if (!isSupported) {
    return (
      <div className="p-6 bg-red-100 border border-red-400 rounded-lg">
        <p className="text-red-700">
          このブラウザはマイク入力に対応していません
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">音声分析</h2>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="flex flex-col items-center gap-4">
          {/* マイク制御ボタン */}
          <div className="flex gap-3">
            <button
              onClick={startMic}
              disabled={isMicActive}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                isMicActive
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-500 text-white hover:bg-green-600'
              }`}
            >
              {isMicActive ? 'マイク使用中' : 'マイク開始'}
            </button>

            <button
              onClick={stopMic}
              disabled={!isMicActive}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                !isMicActive
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-red-500 text-white hover:bg-red-600'
              }`}
            >
              マイク停止
            </button>
          </div>

          {/* 録音制御ボタン */}
          {isMicActive && (
            <div className="flex gap-3">
              <button
                onClick={startRecordingAudio}
                disabled={isRecordingAudio}
                className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                  isRecordingAudio
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-pink-500 text-white hover:bg-pink-600'
                }`}
              >
                {isRecordingAudio ? '● 録音中...' : '🎙 録音開始'}
              </button>

              {isRecordingAudio && (
                <button
                  onClick={stopRecordingAudio}
                  className="px-6 py-3 rounded-lg font-semibold bg-orange-500 text-white hover:bg-orange-600 transition-colors"
                >
                  ⏹ 録音停止
                </button>
              )}
            </div>
          )}

          {isMicActive && (
            <div className="w-full mt-6 space-y-4">
              {/* スペクトログラム */}
              <div className="bg-gray-900 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2">スペクトログラム</h3>
                <div ref={spectrogramRef} className="w-full h-[300px]"></div>
              </div>

              {/* ピッチ表示 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`bg-gradient-to-br rounded-lg p-6 border-2 ${
                  isPitchInRange === true
                    ? 'from-green-50 to-green-100 border-green-400'
                    : isPitchInRange === false
                    ? 'from-red-50 to-red-100 border-red-400'
                    : 'from-blue-50 to-blue-100 border-blue-200'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className={`font-semibold ${
                      isPitchInRange === true
                        ? 'text-green-900'
                        : isPitchInRange === false
                        ? 'text-red-900'
                        : 'text-blue-900'
                    }`}>ピッチ検出</h3>
                    {isPitchInRange !== null && (
                      <span className={`text-xs font-bold px-2 py-1 rounded ${
                        isPitchInRange
                          ? 'bg-green-500 text-white'
                          : 'bg-red-500 text-white'
                      }`}>
                        {isPitchInRange ? '✓ 範囲内' : '✗ 範囲外'}
                      </span>
                    )}
                  </div>
                  {pitchData.frequency ? (
                    <div className="space-y-2">
                      <div className="flex items-baseline gap-2">
                        <span className={`text-4xl font-bold ${
                          isPitchInRange === true
                            ? 'text-green-600'
                            : isPitchInRange === false
                            ? 'text-red-600'
                            : 'text-blue-600'
                        }`}>
                          {pitchData.frequency}
                        </span>
                        <span className={`text-lg ${
                          isPitchInRange === true
                            ? 'text-green-700'
                            : isPitchInRange === false
                            ? 'text-red-700'
                            : 'text-blue-700'
                        }`}>Hz</span>
                      </div>
                      {currentGoal && (
                        <p className="text-xs text-gray-600">
                          目標: {currentGoal.targetPitch.min} - {currentGoal.targetPitch.max} Hz
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-baseline gap-1">
                          <span className="font-semibold text-gray-900">音名:</span>
                          <span className="text-2xl font-bold text-gray-700">
                            {pitchData.note}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span className="font-semibold text-gray-900">セント:</span>
                          <span className="text-lg text-gray-700">
                            {pitchData.cents !== null && pitchData.cents > 0 ? '+' : ''}{pitchData.cents}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-600">音声を検出中...</p>
                  )}
                </div>

                {/* フォルマント表示 */}
                <div className={`bg-gradient-to-br rounded-lg p-6 border-2 ${
                  isF1InRange === true && isF2InRange === true
                    ? 'from-green-50 to-green-100 border-green-400'
                    : isF1InRange === false || isF2InRange === false
                    ? 'from-red-50 to-red-100 border-red-400'
                    : 'from-purple-50 to-purple-100 border-purple-200'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className={`font-semibold ${
                      isF1InRange === true && isF2InRange === true
                        ? 'text-green-900'
                        : isF1InRange === false || isF2InRange === false
                        ? 'text-red-900'
                        : 'text-purple-900'
                    }`}>フォルマント分析</h3>
                    {(isF1InRange !== null || isF2InRange !== null) && (
                      <span className={`text-xs font-bold px-2 py-1 rounded ${
                        isF1InRange && isF2InRange
                          ? 'bg-green-500 text-white'
                          : 'bg-red-500 text-white'
                      }`}>
                        {isF1InRange && isF2InRange ? '✓ 範囲内' : '✗ 範囲外'}
                      </span>
                    )}
                  </div>
                  {formantData.f1 && formantData.f2 ? (
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-gray-900">F1:</span>
                          <span className={`text-2xl font-bold ${
                            isF1InRange === true
                              ? 'text-green-600'
                              : isF1InRange === false
                              ? 'text-red-600'
                              : 'text-purple-600'
                          }`}>
                            {formantData.f1} Hz
                          </span>
                        </div>
                        {currentGoal && (
                          <p className="text-xs text-gray-600 text-right">
                            目標: {currentGoal.targetFormants.f1.min} - {currentGoal.targetFormants.f1.max} Hz
                          </p>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-gray-900">F2:</span>
                          <span className={`text-2xl font-bold ${
                            isF2InRange === true
                              ? 'text-green-600'
                              : isF2InRange === false
                              ? 'text-red-600'
                              : 'text-purple-600'
                          }`}>
                            {formantData.f2} Hz
                          </span>
                        </div>
                        {currentGoal && (
                          <p className="text-xs text-gray-600 text-right">
                            目標: {currentGoal.targetFormants.f2.min} - {currentGoal.targetFormants.f2.max} Hz
                          </p>
                        )}
                      </div>
                      {formantData.f3 && (
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-900">F3:</span>
                          <span className="text-xl font-bold text-gray-700">
                            {formantData.f3} Hz
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-600">フォルマントを分析中...</p>
                  )}
                </div>
              </div>

              {/* 声質判定ヒント */}
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <h3 className="font-semibold text-green-900 mb-2">声質判定の目安</h3>
                <div className="text-sm text-green-800 space-y-1">
                  <p>• <strong>男性的な声:</strong> F1 約500Hz、F2 約1500Hz</p>
                  <p>• <strong>女性的な声:</strong> F1 約700Hz、F2 約2000Hz以上</p>
                  <p>• <strong>ピッチ:</strong> 女性的な声は一般的に180-250Hz程度</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">Safari/iOS 注意事項</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• マイク開始ボタンをタップして AudioContext を再開</li>
            <li>• iOS デバイスが消音モードでないことを確認</li>
            <li>• ブラウザにマイクのアクセス許可を与えてください</li>
          </ul>
        </div>
      </div>

      {/* 録音リスト */}
      {recordings.length > 0 && (
        <div className="mt-8">
          <RecordingList recordings={recordings} onDelete={deleteRecording} />
        </div>
      )}

      {/* 録音比較 */}
      {recordings.length >= 2 && (
        <div className="mt-8">
          <RecordingComparison recordings={recordings} />
        </div>
      )}
    </div>
  );
}
