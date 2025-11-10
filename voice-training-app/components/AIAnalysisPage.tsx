'use client';

import { useState } from 'react';
import { useAudioInput } from '@/hooks/useAudioInput';
import { usePitchDetection } from '@/hooks/usePitchDetection';
import { useFormantAnalysis } from '@/hooks/useFormantAnalysis';
import VoiceClassifier from './VoiceClassifier';
import TrainingPlan from './TrainingPlan';
import { VoiceClassification } from '@/hooks/useVoiceClassification';

export default function AIAnalysisPage() {
  const { isRecording, isSupported, error, startRecording, stopRecording, analyser, audioContext } =
    useAudioInput();
  const pitchData = usePitchDetection(analyser, audioContext);
  const formantData = useFormantAnalysis(analyser, audioContext);

  const [classification, setClassification] = useState<VoiceClassification>({
    type: null,
    confidence: 0,
    features: null,
  });

  if (!isSupported) {
    return (
      <div className="p-6 bg-red-100 border border-red-400 rounded-lg">
        <p className="text-red-700">このブラウザはマイク入力に対応していません</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* マイク制御 */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">マイク設定</h2>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={startRecording}
            disabled={isRecording}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              isRecording
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
          >
            {isRecording ? 'マイク使用中' : 'マイク開始'}
          </button>

          <button
            onClick={stopRecording}
            disabled={!isRecording}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              !isRecording
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-red-500 text-white hover:bg-red-600'
            }`}
          >
            マイク停止
          </button>
        </div>

        {isRecording && (
          <div className="mt-4 p-4 bg-green-100 border border-green-400 rounded">
            <p className="text-green-700 font-semibold">
              マイクが使用可能です。AI声質分析を実行できます。
            </p>
          </div>
        )}
      </div>

      {/* AI声質分析 */}
      <VoiceClassifier
        analyser={analyser}
        audioContext={audioContext}
        currentPitch={pitchData.frequency}
        currentF1={formantData.f1}
        currentF2={formantData.f2}
        onClassificationChange={setClassification}
      />

      {/* パーソナライズトレーニングプラン */}
      <TrainingPlan classification={classification} />
    </div>
  );
}
