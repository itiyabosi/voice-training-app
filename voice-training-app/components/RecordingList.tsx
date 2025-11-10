'use client';

import { useState, useEffect } from 'react';
import { RecordingData } from '@/types/training';

interface RecordingListProps {
  recordings: RecordingData[];
  onDelete: (id: string) => void;
}

interface AudioElementData {
  audio: HTMLAudioElement;
  url: string;
}

export default function RecordingList({ recordings, onDelete }: RecordingListProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioElements] = useState<Map<string, AudioElementData>>(new Map());

  // コンポーネントのクリーンアップ: Blob URLを解放
  useEffect(() => {
    return () => {
      audioElements.forEach(({ audio, url }) => {
        audio.pause();
        URL.revokeObjectURL(url);
      });
      audioElements.clear();
    };
  }, [audioElements]);

  const playRecording = (recording: RecordingData) => {
    // 既存の再生を停止
    if (playingId) {
      const prevAudioData = audioElements.get(playingId);
      if (prevAudioData) {
        prevAudioData.audio.pause();
        prevAudioData.audio.currentTime = 0;
      }
    }

    // 新しい音声を再生
    let audioData = audioElements.get(recording.id);
    if (!audioData) {
      const url = URL.createObjectURL(recording.blob);
      const audio = new Audio(url);
      audioData = { audio, url };
      audioElements.set(recording.id, audioData);

      audio.onended = () => {
        setPlayingId(null);
      };
    }

    audioData.audio.play();
    setPlayingId(recording.id);
  };

  const stopRecording = (id: string) => {
    const audioData = audioElements.get(id);
    if (audioData) {
      audioData.audio.pause();
      audioData.audio.currentTime = 0;
    }
    setPlayingId(null);
  };

  if (recordings.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">録音リスト</h2>
      <div className="space-y-3">
        {recordings.map((recording) => (
          <div
            key={recording.id}
            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                {playingId === recording.id ? (
                  <button
                    onClick={() => stopRecording(recording.id)}
                    className="w-10 h-10 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                  >
                    ⏸
                  </button>
                ) : (
                  <button
                    onClick={() => playRecording(recording)}
                    className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center transition-colors"
                  >
                    ▶
                  </button>
                )}
                <div>
                  <p className="font-semibold text-gray-800">
                    {new Date(recording.createdAt).toLocaleString('ja-JP')}
                  </p>
                  <p className="text-sm text-gray-500">
                    {recording.duration.toFixed(1)}秒
                  </p>
                </div>
              </div>
              <button
                onClick={() => onDelete(recording.id)}
                className="text-red-500 hover:text-red-700 text-sm underline"
              >
                削除
              </button>
            </div>

            {/* メトリクス表示 */}
            <div className="grid grid-cols-3 gap-3 text-sm mt-3 pt-3 border-t border-gray-100">
              <div className="bg-blue-50 rounded p-2">
                <p className="text-xs text-blue-700 font-semibold mb-1">平均ピッチ</p>
                <p className="font-bold text-blue-900">
                  {recording.averagePitch ? `${recording.averagePitch} Hz` : 'N/A'}
                </p>
              </div>
              <div className="bg-purple-50 rounded p-2">
                <p className="text-xs text-purple-700 font-semibold mb-1">平均 F1</p>
                <p className="font-bold text-purple-900">
                  {recording.averageF1 ? `${recording.averageF1} Hz` : 'N/A'}
                </p>
              </div>
              <div className="bg-purple-50 rounded p-2">
                <p className="text-xs text-purple-700 font-semibold mb-1">平均 F2</p>
                <p className="font-bold text-purple-900">
                  {recording.averageF2 ? `${recording.averageF2} Hz` : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
