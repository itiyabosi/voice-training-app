'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { VoiceGoal, PRESET_GOALS } from '@/types/training';

interface GoalContextType {
  currentGoal: VoiceGoal | null;
  setCurrentGoal: (goal: VoiceGoal | null) => void;
  customGoals: VoiceGoal[];
  addCustomGoal: (goal: Omit<VoiceGoal, 'id' | 'createdAt'>) => void;
  removeCustomGoal: (id: string) => void;
  presetGoals: VoiceGoal[];
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export function GoalProvider({ children }: { children: ReactNode }) {
  const [currentGoal, setCurrentGoal] = useState<VoiceGoal | null>(null);
  const [customGoals, setCustomGoals] = useState<VoiceGoal[]>([]);
  const [presetGoals] = useState<VoiceGoal[]>(() =>
    PRESET_GOALS.map((preset, index) => ({
      ...preset,
      id: `preset-${index}`,
      createdAt: new Date(),
    }))
  );

  // LocalStorageから目標を読み込み
  useEffect(() => {
    const savedGoalId = localStorage.getItem('currentGoalId');
    const savedCustomGoals = localStorage.getItem('customGoals');

    if (savedCustomGoals) {
      try {
        const parsed = JSON.parse(savedCustomGoals);
        setCustomGoals(
          parsed.map((g: any) => ({
            ...g,
            createdAt: new Date(g.createdAt),
          }))
        );
      } catch (err) {
        console.error('Failed to parse custom goals:', err);
      }
    }

    if (savedGoalId) {
      const allGoals = [...presetGoals, ...customGoals];
      const goal = allGoals.find((g) => g.id === savedGoalId);
      if (goal) {
        setCurrentGoal(goal);
      }
    }
  }, []);

  // LocalStorageに保存
  useEffect(() => {
    if (currentGoal) {
      localStorage.setItem('currentGoalId', currentGoal.id);
    } else {
      localStorage.removeItem('currentGoalId');
    }
  }, [currentGoal]);

  useEffect(() => {
    localStorage.setItem('customGoals', JSON.stringify(customGoals));
  }, [customGoals]);

  const addCustomGoal = (goal: Omit<VoiceGoal, 'id' | 'createdAt'>) => {
    const newGoal: VoiceGoal = {
      ...goal,
      id: `custom-${Date.now()}`,
      createdAt: new Date(),
    };
    setCustomGoals((prev) => [...prev, newGoal]);
  };

  const removeCustomGoal = (id: string) => {
    setCustomGoals((prev) => prev.filter((g) => g.id !== id));
    if (currentGoal?.id === id) {
      setCurrentGoal(null);
    }
  };

  return (
    <GoalContext.Provider
      value={{
        currentGoal,
        setCurrentGoal,
        customGoals,
        addCustomGoal,
        removeCustomGoal,
        presetGoals,
      }}
    >
      {children}
    </GoalContext.Provider>
  );
}

export function useGoal() {
  const context = useContext(GoalContext);
  if (context === undefined) {
    throw new Error('useGoal must be used within a GoalProvider');
  }
  return context;
}
