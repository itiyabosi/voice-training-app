'use client';

import { useState, useEffect } from 'react';
import { useGoal } from '@/contexts/GoalContext';
import { VoiceClassification } from '@/hooks/useVoiceClassification';
import {
  generateTrainingPlan,
  TrainingPlan as TrainingPlanType,
  getExercisesForWeek,
  getWeeklyProgressMessage,
} from '@/types/training-plan';

interface TrainingPlanProps {
  classification: VoiceClassification;
}

const DIFFICULTY_COLORS = {
  easy: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  hard: 'bg-red-100 text-red-800',
};

const DIFFICULTY_LABELS = {
  easy: '初級',
  medium: '中級',
  hard: '上級',
};

export default function TrainingPlan({ classification }: TrainingPlanProps) {
  const { currentGoal } = useGoal();
  const [plan, setPlan] = useState<TrainingPlanType | null>(null);

  useEffect(() => {
    if (classification.type && classification.features) {
      const generatedPlan = generateTrainingPlan(
        classification.type,
        currentGoal,
        classification.features
      );
      setPlan(generatedPlan);
    }
  }, [classification, currentGoal]);

  if (!plan || !classification.type) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">パーソナライズトレーニングプラン</h2>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
          <p className="text-gray-600 mb-4">
            AI声質分析を実行すると、あなたに合わせたトレーニングプランが生成されます
          </p>
          <p className="text-sm text-gray-500">
            「AI声質分析」セクションで分析を開始してください
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">
        📋 パーソナライズトレーニングプラン
      </h2>

      {/* プラン概要 */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-6 mb-6 border-2 border-indigo-200">
        <h3 className="text-2xl font-bold text-indigo-900 mb-2">{plan.name}</h3>
        <p className="text-indigo-700 mb-4">{plan.description}</p>

        {/* 週次進捗バー */}
        <div className="bg-white/70 rounded p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600 font-semibold">
              {getWeeklyProgressMessage(plan)}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (plan.currentWeek > 1) {
                    setPlan({ ...plan, currentWeek: plan.currentWeek - 1 });
                  }
                }}
                disabled={plan.currentWeek <= 1}
                className={`px-3 py-1 text-sm rounded ${
                  plan.currentWeek <= 1
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-indigo-500 text-white hover:bg-indigo-600'
                }`}
              >
                ← 前週
              </button>
              <button
                onClick={() => {
                  if (plan.currentWeek < plan.estimatedWeeks) {
                    setPlan({ ...plan, currentWeek: plan.currentWeek + 1 });
                  }
                }}
                disabled={plan.currentWeek >= plan.estimatedWeeks}
                className={`px-3 py-1 text-sm rounded ${
                  plan.currentWeek >= plan.estimatedWeeks
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-indigo-500 text-white hover:bg-indigo-600'
                }`}
              >
                次週 →
              </button>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-3 rounded-full transition-all duration-300"
              style={{
                width: `${(plan.currentWeek / plan.estimatedWeeks) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white/70 rounded p-3">
            <p className="text-sm text-gray-600 font-semibold mb-1">週次目標</p>
            <p className="text-lg font-bold text-indigo-900">{plan.weeklyGoal}</p>
          </div>
          <div className="bg-white/70 rounded p-3">
            <p className="text-sm text-gray-600 font-semibold mb-1">推定期間</p>
            <p className="text-lg font-bold text-indigo-900">{plan.estimatedWeeks}週間</p>
          </div>
        </div>
      </div>

      {/* エクササイズリスト */}
      <div className="space-y-4">
        <h4 className="text-xl font-bold text-gray-800 mb-3">
          今週の推奨エクササイズ ({getExercisesForWeek(plan, plan.currentWeek).length}個)
        </h4>

        {getExercisesForWeek(plan, plan.currentWeek).map((exercise, index) => (
          <div
            key={exercise.id}
            className="border-2 border-gray-200 rounded-lg p-5 hover:border-indigo-300 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl font-bold text-indigo-600">
                    {index + 1}
                  </span>
                  <h5 className="text-lg font-bold text-gray-800">{exercise.title}</h5>
                </div>
                <p className="text-gray-600 text-sm">{exercise.description}</p>
              </div>

              <div className="flex flex-col gap-2 items-end ml-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    DIFFICULTY_COLORS[exercise.difficulty]
                  }`}
                >
                  {DIFFICULTY_LABELS[exercise.difficulty]}
                </span>
                <span className="text-sm text-gray-600">⏱ {exercise.duration}分</span>
              </div>
            </div>

            {/* 実施方法 */}
            <div className="bg-gray-50 rounded p-4 mt-3">
              <p className="text-sm font-semibold text-gray-700 mb-2">実施方法:</p>
              <ol className="text-sm text-gray-700 space-y-1">
                {exercise.instructions.map((instruction, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold min-w-[20px]">
                      {idx + 1}.
                    </span>
                    <span>{instruction}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ))}
      </div>

      {/* 注意事項 */}
      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-semibold text-yellow-900 mb-2">⚠️ 注意事項</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• 無理をせず、自分のペースで練習してください</li>
          <li>• 喉に違和感がある場合は休憩を取りましょう</li>
          <li>• 毎日少しずつ練習するのが効果的です</li>
          <li>• 録音機能で進捗を記録すると良いでしょう</li>
        </ul>
      </div>

      {/* 目標との比較 */}
      {plan.targetGoal && classification.features && (
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-3">🎯 現在値と目標値の比較</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white rounded p-3">
              <p className="text-xs text-gray-600 mb-1">ピッチ</p>
              <p className="text-sm">
                <span className="font-bold text-blue-700">
                  {classification.features.avgPitch.toFixed(1)} Hz
                </span>
                <span className="text-gray-500 mx-2">→</span>
                <span className="font-bold text-green-700">
                  {plan.targetGoal.targetPitch.min}-{plan.targetGoal.targetPitch.max} Hz
                </span>
              </p>
            </div>
            <div className="bg-white rounded p-3">
              <p className="text-xs text-gray-600 mb-1">F1</p>
              <p className="text-sm">
                <span className="font-bold text-blue-700">
                  {classification.features.avgF1.toFixed(0)} Hz
                </span>
                <span className="text-gray-500 mx-2">→</span>
                <span className="font-bold text-green-700">
                  {plan.targetGoal.targetFormants.f1.min}-
                  {plan.targetGoal.targetFormants.f1.max} Hz
                </span>
              </p>
            </div>
            <div className="bg-white rounded p-3">
              <p className="text-xs text-gray-600 mb-1">F2</p>
              <p className="text-sm">
                <span className="font-bold text-blue-700">
                  {classification.features.avgF2.toFixed(0)} Hz
                </span>
                <span className="text-gray-500 mx-2">→</span>
                <span className="font-bold text-green-700">
                  {plan.targetGoal.targetFormants.f2.min}-
                  {plan.targetGoal.targetFormants.f2.max} Hz
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
