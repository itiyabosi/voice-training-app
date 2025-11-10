// 訓練目標の型定義
export interface VoiceGoal {
  id: string;
  name: string;
  targetPitch: {
    min: number;
    max: number;
  };
  targetFormants: {
    f1: {
      min: number;
      max: number;
    };
    f2: {
      min: number;
      max: number;
    };
  };
  createdAt: Date;
}

// プリセット目標
export const PRESET_GOALS: Omit<VoiceGoal, 'id' | 'createdAt'>[] = [
  {
    name: '女性的な声（低め）',
    targetPitch: { min: 180, max: 220 },
    targetFormants: {
      f1: { min: 650, max: 750 },
      f2: { min: 1900, max: 2100 },
    },
  },
  {
    name: '女性的な声（標準）',
    targetPitch: { min: 200, max: 250 },
    targetFormants: {
      f1: { min: 700, max: 800 },
      f2: { min: 2000, max: 2200 },
    },
  },
  {
    name: '女性的な声（高め）',
    targetPitch: { min: 220, max: 280 },
    targetFormants: {
      f1: { min: 750, max: 850 },
      f2: { min: 2100, max: 2400 },
    },
  },
  {
    name: '中性的な声',
    targetPitch: { min: 150, max: 200 },
    targetFormants: {
      f1: { min: 550, max: 650 },
      f2: { min: 1700, max: 1900 },
    },
  },
  {
    name: '男性的な声',
    targetPitch: { min: 100, max: 150 },
    targetFormants: {
      f1: { min: 450, max: 550 },
      f2: { min: 1400, max: 1600 },
    },
  },
];

// 録音データの型定義
export interface RecordingData {
  id: string;
  blob: Blob;
  duration: number;
  averagePitch: number | null;
  averageF1: number | null;
  averageF2: number | null;
  goalId: string | null;
  createdAt: Date;
}

// 進捗データの型定義
export interface ProgressData {
  date: string;
  sessionCount: number;
  averagePitch: number;
  averageF1: number;
  averageF2: number;
  totalDuration: number;
  goalId?: string | null;
}
