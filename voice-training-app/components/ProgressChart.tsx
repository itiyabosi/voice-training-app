'use client';

import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
} from 'chart.js';
import { ProgressData } from '@/types/training';
import { formatDate, isValidFrequency } from '@/lib/utils';

// Chart.jsのコンポーネント登録
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface ProgressChartProps {
  progressData: ProgressData[];
  metric?: 'pitch' | 'f1' | 'f2' | 'all';
}

export default function ProgressChart({ progressData, metric = 'all' }: ProgressChartProps) {
  if (!progressData || progressData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">進捗グラフ</h3>
        <div className="flex flex-col items-center py-8">
          <div className="text-6xl mb-4">📊</div>
          <p className="text-gray-600 text-center">
            データがありません。録音を開始して進捗を記録しましょう。
          </p>
        </div>
      </div>
    );
  }

  // データの検証
  const validData = progressData.filter(
    (d) =>
      d &&
      d.date &&
      isValidFrequency(d.averagePitch) &&
      isValidFrequency(d.averageF1) &&
      isValidFrequency(d.averageF2)
  );

  if (validData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">進捗グラフ</h3>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800 text-sm">
            ⚠️ 有効なデータがありません。録音にメトリクスが含まれていることを確認してください。
          </p>
        </div>
      </div>
    );
  }

  const labels = validData.map((d) => formatDate(d.date, 'short'));

  const datasets = [];

  if (metric === 'pitch' || metric === 'all') {
    datasets.push({
      label: 'ピッチ (Hz)',
      data: validData.map((d) => d.averagePitch),
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.5)',
      yAxisID: 'y',
      tension: 0.3, // 曲線を滑らかに
    });
  }

  if (metric === 'f1' || metric === 'all') {
    datasets.push({
      label: 'F1 (Hz)',
      data: validData.map((d) => d.averageF1),
      borderColor: 'rgb(168, 85, 247)',
      backgroundColor: 'rgba(168, 85, 247, 0.5)',
      yAxisID: 'y',
      tension: 0.3,
    });
  }

  if (metric === 'f2' || metric === 'all') {
    datasets.push({
      label: 'F2 (Hz)',
      data: validData.map((d) => d.averageF2),
      borderColor: 'rgb(236, 72, 153)',
      backgroundColor: 'rgba(236, 72, 153, 0.5)',
      yAxisID: 'y',
      tension: 0.3,
    });
  }

  const chartData = {
    labels,
    datasets,
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: '音声メトリクスの推移',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed.y !== null) {
              label += Math.round(context.parsed.y * 10) / 10 + ' Hz';
            }
            return label;
          },
        },
      },
    },
    scales: {
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        beginAtZero: false,
        title: {
          display: true,
          text: '周波数 (Hz)',
        },
      },
    },
  };

  const latestData = validData[validData.length - 1];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <Line options={options} data={chartData} />

      {latestData && (
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-xs text-blue-600 font-semibold mb-1">最新ピッチ</p>
            <p className="text-lg font-bold text-blue-900">
              {Math.round(latestData.averagePitch * 10) / 10} Hz
            </p>
          </div>
          <div className="bg-purple-50 rounded-lg p-3">
            <p className="text-xs text-purple-600 font-semibold mb-1">最新 F1</p>
            <p className="text-lg font-bold text-purple-900">
              {Math.round(latestData.averageF1)} Hz
            </p>
          </div>
          <div className="bg-pink-50 rounded-lg p-3">
            <p className="text-xs text-pink-600 font-semibold mb-1">最新 F2</p>
            <p className="text-lg font-bold text-pink-900">
              {Math.round(latestData.averageF2)} Hz
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
