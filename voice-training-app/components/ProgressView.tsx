'use client';

import { useProgress } from '@/hooks/useProgress';
import { useEffect } from 'react';
import ProgressChart from './ProgressChart';
import { formatDate, formatFrequency } from '@/lib/utils';

export default function ProgressView() {
  const { progressData, isLoading, loadProgress } = useProgress();

  useEffect(() => {
    loadProgress(30); // 過去30日間のデータを読み込み
  }, [loadProgress]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">進捗データ</h2>
        <p className="text-gray-600">読み込み中...</p>
      </div>
    );
  }

  if (progressData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">進捗データ</h2>
        <p className="text-gray-600">まだ録音データがありません。録音を開始して進捗を追跡しましょう。</p>
      </div>
    );
  }

  // データを新しい順にソート
  const sortedData = [...progressData].sort((a, b) => b.date.localeCompare(a.date));
  // グラフ用に古い順にソート
  const chartData = [...progressData].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      {/* 進捗グラフ */}
      <ProgressChart progressData={chartData} />

      {/* 進捗データテーブル */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">進捗データ（過去30日間）</h2>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-300">
              <th className="text-left py-3 px-4 font-semibold text-gray-700">日付</th>
              <th className="text-center py-3 px-4 font-semibold text-gray-700">セッション数</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">平均ピッチ</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">平均 F1</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">平均 F2</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map((data) => (
              <tr key={data.date} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                <td className="py-3 px-4 text-gray-800">
                  {formatDate(data.date, 'long')}
                </td>
                <td className="text-center py-3 px-4">
                  <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-semibold">
                    {data.sessionCount}
                  </span>
                </td>
                <td className="text-right py-3 px-4">
                  <span className="font-semibold text-blue-600">
                    {formatFrequency(data.averagePitch, 1)}
                  </span>
                </td>
                <td className="text-right py-3 px-4">
                  <span className="font-semibold text-purple-600">
                    {formatFrequency(data.averageF1, 0)}
                  </span>
                </td>
                <td className="text-right py-3 px-4">
                  <span className="font-semibold text-purple-600">
                    {formatFrequency(data.averageF2, 0)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 統計サマリー */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-blue-700 font-semibold mb-1">総セッション数</p>
          <p className="text-3xl font-bold text-blue-900">
            {sortedData.reduce((sum, d) => sum + d.sessionCount, 0)}
          </p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
          <p className="text-sm text-green-700 font-semibold mb-1">練習日数</p>
          <p className="text-3xl font-bold text-green-900">{sortedData.length}日</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
          <p className="text-sm text-purple-700 font-semibold mb-1">最新の平均ピッチ</p>
          <p className="text-3xl font-bold text-purple-900">
            {formatFrequency(sortedData[0]?.averagePitch, 1)}
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
