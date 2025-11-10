/**
 * 共通ユーティリティ関数
 */

// 日付フォーマット
export function formatDate(date: Date | string, format: 'short' | 'long' | 'full' = 'short'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  if (isNaN(dateObj.getTime())) {
    return '無効な日付';
  }

  switch (format) {
    case 'short':
      // MM/DD形式
      return `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
    case 'long':
      // YYYY/MM/DD形式
      return dateObj.toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    case 'full':
      // YYYY年MM月DD日 HH:MM形式
      return dateObj.toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    default:
      return dateObj.toLocaleDateString('ja-JP');
  }
}

// 周波数フォーマット
export function formatFrequency(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || isNaN(value)) {
    return 'N/A';
  }
  return `${value.toFixed(decimals)} Hz`;
}

// 時間フォーマット（秒を分:秒に変換）
export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) {
    return '0:00';
  }

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// 差分計算
export function calculateDifference(val1: number | null, val2: number | null): string {
  if (val1 === null || val2 === null) return 'N/A';
  const diff = val2 - val1;
  return diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1);
}

// パーセンテージ変化計算
export function calculatePercentChange(val1: number | null, val2: number | null): string {
  if (val1 === null || val2 === null || val1 === 0) return 'N/A';
  const percent = ((val2 - val1) / val1) * 100;
  return percent > 0 ? `+${percent.toFixed(1)}%` : `${percent.toFixed(1)}%`;
}

// 音符名への変換（周波数 → 音符）
export function frequencyToNote(frequency: number): { note: string; cents: number } {
  const A4 = 440;
  const C0 = A4 * Math.pow(2, -4.75);
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const halfSteps = 12 * Math.log2(frequency / C0);
  const noteIndex = Math.round(halfSteps) % 12;
  const octave = Math.floor(Math.round(halfSteps) / 12);
  const cents = Math.floor((halfSteps - Math.round(halfSteps)) * 100);

  return {
    note: `${noteNames[noteIndex]}${octave}`,
    cents: cents,
  };
}

// 声質タイプのラベル取得
export const VOICE_TYPE_LABELS: Record<string, string> = {
  masculine: '男性的な声',
  feminine: '女性的な声',
  neutral: '中性的な声',
};

export function getVoiceTypeLabel(type: string | null): string {
  if (!type) return '未分類';
  return VOICE_TYPE_LABELS[type] || '不明';
}

// 難易度のラベルとカラー
export const DIFFICULTY_CONFIG = {
  easy: { label: '初級', color: 'bg-green-100 text-green-800' },
  medium: { label: '中級', color: 'bg-yellow-100 text-yellow-800' },
  hard: { label: '上級', color: 'bg-red-100 text-red-800' },
} as const;

// バリデーション関数
export function isValidFrequency(value: number | null | undefined): boolean {
  return value !== null && value !== undefined && !isNaN(value) && value > 0;
}

export function isValidDate(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return !isNaN(dateObj.getTime());
}

// クラス名の結合（条件付きクラス名）
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
