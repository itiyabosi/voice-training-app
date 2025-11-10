import { VoiceType } from '@/hooks/useVoiceClassification';
import { VoiceGoal } from './training';

export interface TrainingExercise {
  id: string;
  title: string;
  description: string;
  targetMetric: 'pitch' | 'f1' | 'f2' | 'resonance';
  difficulty: 'easy' | 'medium' | 'hard';
  duration: number; // minutes
  instructions: string[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  description: string;
  currentVoiceType: VoiceType;
  targetGoal: VoiceGoal | null;
  weeklyGoal: string;
  exercises: TrainingExercise[];
  estimatedWeeks: number;
  currentWeek: number; // 現在の週（1から開始）
  createdAt: Date;
}

// エクササイズデータベース
export const EXERCISE_DATABASE: Record<string, TrainingExercise> = {
  'pitch-up-basic': {
    id: 'pitch-up-basic',
    title: 'ピッチアップ基礎練習',
    description: '徐々にピッチを上げる基礎トレーニング',
    targetMetric: 'pitch',
    difficulty: 'easy',
    duration: 5,
    instructions: [
      '「あー」と低い声で5秒間発声',
      '徐々にピッチを上げていく',
      '目標ピッチ（180-200Hz）に到達するまで繰り返す',
      '1日3セット実施',
    ],
  },
  'pitch-up-intermediate': {
    id: 'pitch-up-intermediate',
    title: 'ピッチアップ中級',
    description: '安定したピッチ維持トレーニング',
    targetMetric: 'pitch',
    difficulty: 'medium',
    duration: 10,
    instructions: [
      '目標ピッチ（200-220Hz）で「あー」を10秒維持',
      'ピッチが下がらないよう注意',
      '休憩を挟みながら5セット',
      'スペクトログラムで確認',
    ],
  },
  'formant-shift': {
    id: 'formant-shift',
    title: 'フォルマントシフト練習',
    description: 'F2フォルマントを上げる練習',
    targetMetric: 'f2',
    difficulty: 'medium',
    duration: 10,
    instructions: [
      '「い」の母音で発声（F2が高くなりやすい）',
      '舌を前方に保ち、口腔を広げる',
      'F2が2000Hz以上になるよう調整',
      '慣れたら「あ」「え」でも実施',
    ],
  },
  'resonance-control': {
    id: 'resonance-control',
    title: '共鳴コントロール',
    description: '鼻腔・口腔共鳴のバランス調整',
    targetMetric: 'resonance',
    difficulty: 'hard',
    duration: 15,
    instructions: [
      'ハミング（鼻腔共鳴）から始める',
      '徐々に口を開けて母音へ移行',
      '共鳴位置を意識しながら発声',
      'F1とF2のバランスを確認',
    ],
  },
  'pitch-stability': {
    id: 'pitch-stability',
    title: 'ピッチ安定性向上',
    description: '一定のピッチを長時間維持する練習',
    targetMetric: 'pitch',
    difficulty: 'medium',
    duration: 10,
    instructions: [
      '目標ピッチで30秒間「あー」を維持',
      'ピッチのブレを±5Hz以内に抑える',
      '3セット実施',
      'リアルタイムフィードバックを活用',
    ],
  },
  'f1-control': {
    id: 'f1-control',
    title: 'F1フォルマント調整',
    description: 'F1フォルマントを目標範囲に調整',
    targetMetric: 'f1',
    difficulty: 'easy',
    duration: 8,
    instructions: [
      '口の開き方を変えながら「あー」を発声',
      'F1が目標範囲（650-750Hz）に入るよう調整',
      '舌の位置も意識する',
      '5セット実施',
    ],
  },
};

// トレーニングプラン生成ロジック
export function generateTrainingPlan(
  currentVoiceType: VoiceType,
  targetGoal: VoiceGoal | null,
  currentMetrics: {
    avgPitch: number;
    avgF1: number;
    avgF2: number;
  }
): TrainingPlan {
  const exercises: TrainingExercise[] = [];
  let weeklyGoal = '';
  let estimatedWeeks = 4;

  if (!targetGoal || !currentVoiceType) {
    return {
      id: `plan-${Date.now()}`,
      name: '基礎トレーニングプラン',
      description: '目標を設定してパーソナライズプランを作成しましょう',
      currentVoiceType,
      targetGoal,
      weeklyGoal: '目標設定を行ってください',
      exercises: [
        EXERCISE_DATABASE['pitch-up-basic'],
        EXERCISE_DATABASE['f1-control'],
      ],
      estimatedWeeks: 4,
      currentWeek: 1,
      createdAt: new Date(),
    };
  }

  const pitchGap = targetGoal.targetPitch.min - currentMetrics.avgPitch;
  const f1Gap = targetGoal.targetFormants.f1.min - currentMetrics.avgF1;
  const f2Gap = targetGoal.targetFormants.f2.min - currentMetrics.avgF2;

  // ピッチ調整が必要
  if (Math.abs(pitchGap) > 20) {
    if (pitchGap > 0) {
      exercises.push(EXERCISE_DATABASE['pitch-up-basic']);
      exercises.push(EXERCISE_DATABASE['pitch-up-intermediate']);
      exercises.push(EXERCISE_DATABASE['pitch-stability']);
    }
    estimatedWeeks = Math.max(estimatedWeeks, Math.ceil(Math.abs(pitchGap) / 10));
  }

  // F1調整が必要
  if (Math.abs(f1Gap) > 50) {
    exercises.push(EXERCISE_DATABASE['f1-control']);
  }

  // F2調整が必要
  if (Math.abs(f2Gap) > 100) {
    exercises.push(EXERCISE_DATABASE['formant-shift']);
    exercises.push(EXERCISE_DATABASE['resonance-control']);
    estimatedWeeks = Math.max(estimatedWeeks, 6);
  }

  // 週次目標設定
  if (pitchGap > 20) {
    weeklyGoal = `ピッチを${Math.ceil(pitchGap / estimatedWeeks)}Hz上げる`;
  } else if (f2Gap > 100) {
    weeklyGoal = `F2を${Math.ceil(f2Gap / estimatedWeeks)}Hz上げる`;
  } else {
    weeklyGoal = '現在の声質を安定させる';
  }

  return {
    id: `plan-${Date.now()}`,
    name: `${targetGoal.name}達成プラン`,
    description: `あなたの声を「${targetGoal.name}」に近づけるためのパーソナライズプラン`,
    currentVoiceType,
    targetGoal,
    weeklyGoal,
    exercises,
    estimatedWeeks,
    currentWeek: 1, // 初期値は1週目
    createdAt: new Date(),
  };
}

// 週ごとのエクササイズを段階的に生成
export function getExercisesForWeek(
  plan: TrainingPlan,
  week: number
): TrainingExercise[] {
  const allExercises = plan.exercises;

  // エクササイズがない場合
  if (allExercises.length === 0) {
    return [];
  }

  // 難易度別に分類
  const easyExercises = allExercises.filter((e) => e.difficulty === 'easy');
  const mediumExercises = allExercises.filter((e) => e.difficulty === 'medium');
  const hardExercises = allExercises.filter((e) => e.difficulty === 'hard');

  const weeklyExercises: TrainingExercise[] = [];

  // Week 1-2: 基礎エクササイズ
  if (week <= 2) {
    weeklyExercises.push(...easyExercises.slice(0, 2));
  }
  // Week 3-4: 基礎 + 中級
  else if (week <= 4) {
    weeklyExercises.push(...easyExercises.slice(0, 1));
    weeklyExercises.push(...mediumExercises.slice(0, 2));
  }
  // Week 5+: 中級 + 上級
  else {
    weeklyExercises.push(...mediumExercises.slice(0, 2));
    weeklyExercises.push(...hardExercises.slice(0, 1));
  }

  return weeklyExercises.length > 0 ? weeklyExercises : allExercises;
}

// 週次進捗メッセージ生成
export function getWeeklyProgressMessage(plan: TrainingPlan): string {
  const { currentWeek, estimatedWeeks } = plan;
  const progress = Math.round((currentWeek / estimatedWeeks) * 100);

  if (currentWeek <= 2) {
    return `基礎トレーニング期間（Week ${currentWeek}/${estimatedWeeks}）- 進捗: ${progress}%`;
  } else if (currentWeek <= 4) {
    return `中級トレーニング期間（Week ${currentWeek}/${estimatedWeeks}）- 進捗: ${progress}%`;
  } else {
    return `上級トレーニング期間（Week ${currentWeek}/${estimatedWeeks}）- 進捗: ${progress}%`;
  }
}
