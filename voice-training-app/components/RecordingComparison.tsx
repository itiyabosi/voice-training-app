'use client';

import { useState, useEffect, useMemo } from 'react';
import { RecordingData } from '@/types/training';
import { calculateDifference, calculatePercentChange } from '@/lib/utils';

interface RecordingComparisonProps {
  recordings: RecordingData[];
}

export default function RecordingComparison({ recordings }: RecordingComparisonProps) {
  const [recording1, setRecording1] = useState<RecordingData | null>(null);
  const [recording2, setRecording2] = useState<RecordingData | null>(null);
  const [blobUrl1, setBlobUrl1] = useState<string | null>(null);
  const [blobUrl2, setBlobUrl2] = useState<string | null>(null);

  // 最初と最後の録音をデフォルトで選択
  useEffect(() => {
    if (recordings.length >= 2) {
      const sorted = [...recordings].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
      );
      setRecording1(sorted[0]); // 最古
      setRecording2(sorted[sorted.length - 1]); // 最新
    }
  }, [recordings]);

  // Blob URLの作成とクリーンアップ
  useEffect(() => {
    if (recording1) {
      const url = URL.createObjectURL(recording1.blob);
      setBlobUrl1(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setBlobUrl1(null);
    }
  }, [recording1]);

  useEffect(() => {
    if (recording2) {
      const url = URL.createObjectURL(recording2.blob);
      setBlobUrl2(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setBlobUrl2(null);
    }
  }, [recording2]);

  // 差分計算（メモ化）
  const differences = useMemo(() => {
    if (!recording1 || !recording2) return null;

    return {
      pitch: {
        diff: calculateDifference(recording1.averagePitch, recording2.averagePitch),
        percent: calculatePercentChange(recording1.averagePitch, recording2.averagePitch),
      },
      f1: {
        diff: calculateDifference(recording1.averageF1, recording2.averageF1),
        percent: calculatePercentChange(recording1.averageF1, recording2.averageF1),
      },
      f2: {
        diff: calculateDifference(recording1.averageF2, recording2.averageF2),
        percent: calculatePercentChange(recording1.averageF2, recording2.averageF2),
      },
    };
  }, [recording1, recording2]);

  if (recordings.length < 2) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">録音比較</h2>
        <p className="text-gray-600 text-center py-8">
          比較するには2つ以上の録音が必要です。録音を続けて進捗を比較しましょう。
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">録音比較</h2>

      {/* 録音選択 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            録音A（比較元）
          </label>
          <select
            value={recording1?.id || ''}
            onChange={(e) => {
              const rec = recordings.find((r) => r.id === e.target.value);
              setRecording1(rec || null);
            }}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            {recordings.map((rec) => (
              <option key={rec.id} value={rec.id}>
                {new Date(rec.createdAt).toLocaleString('ja-JP')} (
                {rec.duration.toFixed(1)}秒)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            録音B（比較先）
          </label>
          <select
            value={recording2?.id || ''}
            onChange={(e) => {
              const rec = recordings.find((r) => r.id === e.target.value);
              setRecording2(rec || null);
            }}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            {recordings.map((rec) => (
              <option key={rec.id} value={rec.id}>
                {new Date(rec.createdAt).toLocaleString('ja-JP')} (
                {rec.duration.toFixed(1)}秒)
              </option>
            ))}
          </select>
        </div>
      </div>

      {recording1 && recording2 && (
        <>
          {/* 比較表 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* 録音A */}
            <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-300">
              <h3 className="font-bold text-blue-900 mb-3 flex items-center justify-between">
                <span>録音A</span>
                <span className="text-sm font-normal text-blue-700">
                  {new Date(recording1.createdAt).toLocaleDateString('ja-JP')}
                </span>
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-blue-700">平均ピッチ:</span>
                  <span className="font-semibold text-blue-900">
                    {recording1.averagePitch?.toFixed(1) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">平均 F1:</span>
                  <span className="font-semibold text-blue-900">
                    {recording1.averageF1?.toFixed(0) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">平均 F2:</span>
                  <span className="font-semibold text-blue-900">
                    {recording1.averageF2?.toFixed(0) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">録音時間:</span>
                  <span className="font-semibold text-blue-900">
                    {recording1.duration.toFixed(1)} 秒
                  </span>
                </div>
              </div>

              {/* 音声再生 */}
              <div className="mt-4">
                {blobUrl1 && (
                  <audio
                    controls
                    className="w-full"
                    src={blobUrl1}
                    aria-label="録音Aの音声"
                  />
                )}
              </div>
            </div>

            {/* 録音B */}
            <div className="bg-green-50 rounded-lg p-4 border-2 border-green-300">
              <h3 className="font-bold text-green-900 mb-3 flex items-center justify-between">
                <span>録音B</span>
                <span className="text-sm font-normal text-green-700">
                  {new Date(recording2.createdAt).toLocaleDateString('ja-JP')}
                </span>
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-green-700">平均ピッチ:</span>
                  <span className="font-semibold text-green-900">
                    {recording2.averagePitch?.toFixed(1) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">平均 F1:</span>
                  <span className="font-semibold text-green-900">
                    {recording2.averageF1?.toFixed(0) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">平均 F2:</span>
                  <span className="font-semibold text-green-900">
                    {recording2.averageF2?.toFixed(0) || 'N/A'} Hz
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">録音時間:</span>
                  <span className="font-semibold text-green-900">
                    {recording2.duration.toFixed(1)} 秒
                  </span>
                </div>
              </div>

              {/* 音声再生 */}
              <div className="mt-4">
                {blobUrl2 && (
                  <audio
                    controls
                    className="w-full"
                    src={blobUrl2}
                    aria-label="録音Bの音声"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 差分表示 */}
          {differences && (
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6 border-2 border-purple-300">
              <h3 className="font-bold text-purple-900 mb-4 text-lg">
                変化量（録音B - 録音A）
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/70 rounded-lg p-4">
                  <p className="text-sm text-purple-700 mb-1">ピッチ変化</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {differences.pitch.diff} Hz
                  </p>
                  <p className="text-xs text-purple-600 mt-1">
                    {differences.pitch.percent}
                  </p>
                </div>
                <div className="bg-white/70 rounded-lg p-4">
                  <p className="text-sm text-purple-700 mb-1">F1 変化</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {differences.f1.diff} Hz
                  </p>
                  <p className="text-xs text-purple-600 mt-1">
                    {differences.f1.percent}
                  </p>
                </div>
                <div className="bg-white/70 rounded-lg p-4">
                  <p className="text-sm text-purple-700 mb-1">F2 変化</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {differences.f2.diff} Hz
                  </p>
                  <p className="text-xs text-purple-600 mt-1">
                    {differences.f2.percent}
                  </p>
                </div>
              </div>

              {/* 解釈ヒント */}
              <div className="mt-4 p-3 bg-white/50 rounded border border-purple-200">
                <p className="text-sm text-purple-800">
                  <span className="font-semibold">💡 ヒント: </span>
                  {(() => {
                    if (recording2.averagePitch && recording1.averagePitch) {
                      if (recording2.averagePitch > recording1.averagePitch) {
                        return 'ピッチが上がっています。女性的な声に近づいています。';
                      } else {
                        return 'ピッチが下がっています。男性的な声に近づいています。';
                      }
                    }
                    return '---';
                  })()}
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
