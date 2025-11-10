'use client';

import { useState } from 'react';
import { useGoal } from '@/contexts/GoalContext';
import { VoiceGoal } from '@/types/training';

export default function GoalSelector() {
  const { currentGoal, setCurrentGoal, presetGoals, customGoals } = useGoal();
  const [showModal, setShowModal] = useState(false);

  const allGoals = [...presetGoals, ...customGoals];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">目標設定</h2>

      {currentGoal ? (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border-2 border-purple-300">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-purple-900">{currentGoal.name}</h3>
              <button
                onClick={() => setCurrentGoal(null)}
                className="text-sm text-purple-600 hover:text-purple-800 underline"
              >
                変更
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-white/70 rounded p-2">
                <p className="font-semibold text-purple-900 mb-1">目標ピッチ</p>
                <p className="text-purple-700">
                  {currentGoal.targetPitch.min} - {currentGoal.targetPitch.max} Hz
                </p>
              </div>
              <div className="bg-white/70 rounded p-2">
                <p className="font-semibold text-purple-900 mb-1">目標 F1</p>
                <p className="text-purple-700">
                  {currentGoal.targetFormants.f1.min} - {currentGoal.targetFormants.f1.max} Hz
                </p>
              </div>
              <div className="bg-white/70 rounded p-2 col-span-2">
                <p className="font-semibold text-purple-900 mb-1">目標 F2</p>
                <p className="text-purple-700">
                  {currentGoal.targetFormants.f2.min} - {currentGoal.targetFormants.f2.max} Hz
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-gray-600">
            練習の目標を選択してください
          </p>
          <div className="grid grid-cols-1 gap-3">
            {allGoals.map((goal) => (
              <button
                key={goal.id}
                onClick={() => setCurrentGoal(goal)}
                className="text-left p-4 rounded-lg border-2 border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition-all"
              >
                <h4 className="font-semibold text-gray-800 mb-2">{goal.name}</h4>
                <div className="grid grid-cols-3 gap-2 text-xs text-gray-600">
                  <div>
                    <span className="font-medium">ピッチ:</span> {goal.targetPitch.min}-
                    {goal.targetPitch.max}Hz
                  </div>
                  <div>
                    <span className="font-medium">F1:</span> {goal.targetFormants.f1.min}-
                    {goal.targetFormants.f1.max}Hz
                  </div>
                  <div>
                    <span className="font-medium">F2:</span> {goal.targetFormants.f2.min}-
                    {goal.targetFormants.f2.max}Hz
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
