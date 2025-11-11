'use client';

import { useEffect, useRef } from 'react';

interface SpectralEnvelopeVisualizerProps {
  spectralEnvelope: number[];
  timbreBand2_4kHz: number;
  sampleRate: number;
  width?: number;
  height?: number;
}

export default function SpectralEnvelopeVisualizer({
  spectralEnvelope,
  timbreBand2_4kHz,
  sampleRate,
  width = 600,
  height = 200,
}: SpectralEnvelopeVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || spectralEnvelope.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas初期化
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, height);

    // スペクトル包絡の描画
    const dataPoints = spectralEnvelope.length;
    const binWidth = width / dataPoints;

    // グラデーション作成
    const gradient = ctx.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, 'rgba(79, 70, 229, 0.3)');
    gradient.addColorStop(0.5, 'rgba(139, 92, 246, 0.5)');
    gradient.addColorStop(1, 'rgba(167, 139, 250, 0.8)');

    ctx.fillStyle = gradient;
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(0, height);

    // スペクトル包絡を描画
    for (let i = 0; i < dataPoints; i++) {
      const x = i * binWidth;
      const normalizedValue = spectralEnvelope[i] / 255; // 0-1に正規化
      const y = height - normalizedValue * height;

      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2-4kHz帯域のハイライト
    const freqPerBin = sampleRate / (2 * dataPoints);
    const bin2kHz = Math.floor(2000 / freqPerBin);
    const bin4kHz = Math.floor(4000 / freqPerBin);

    if (bin2kHz < dataPoints && bin4kHz < dataPoints) {
      const x1 = bin2kHz * binWidth;
      const x2 = bin4kHz * binWidth;

      // 半透明の黄色でハイライト
      ctx.fillStyle = 'rgba(252, 211, 77, 0.2)';
      ctx.fillRect(x1, 0, x2 - x1, height);

      // 境界線
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, height);
      ctx.moveTo(x2, 0);
      ctx.lineTo(x2, height);
      ctx.stroke();
      ctx.setLineDash([]);

      // ラベル
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('2kHz', x1 + 5, 20);
      ctx.fillText('4kHz', x2 - 50, 20);
      ctx.fillText('声色決定帯域', (x1 + x2) / 2 - 40, height - 10);
    }

    // 周波数軸のラベル
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    const labelFreqs = [0, 1000, 2000, 3000, 4000, 5000, 6000, 8000];

    labelFreqs.forEach(freq => {
      const bin = Math.floor(freq / freqPerBin);
      if (bin < dataPoints) {
        const x = bin * binWidth;
        ctx.fillText(`${freq / 1000}k`, x, height - 5);
      }
    });

    // グリッド線
    ctx.strokeStyle = 'rgba(156, 163, 175, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const y = (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

  }, [spectralEnvelope, timbreBand2_4kHz, sampleRate, width, height]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-800">
          スペクトル包絡（Spectral Envelope）
        </h4>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600">2-4kHz帯域エネルギー:</span>
          <span className="text-sm font-bold text-yellow-600">
            {(timbreBand2_4kHz * 100).toFixed(1)}%
          </span>
        </div>
      </div>
      <div className="bg-gray-900 rounded-lg p-2">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full"
          style={{ maxWidth: '100%', height: 'auto' }}
        />
      </div>
      <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
        <p className="mb-1">
          <strong>スペクトル包絡</strong>: 周波数スペクトル全体のエネルギー分布。声色（Timbre）の主要決定要因。
        </p>
        <p>
          <strong className="text-yellow-600">2-4kHz帯域</strong>:
          研究により、この帯域が声色を定量化する最も重要なパラメーターであることが判明（Nature 2022）。
        </p>
      </div>
    </div>
  );
}
