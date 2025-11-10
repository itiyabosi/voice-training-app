import { useState, useEffect, useCallback } from 'react';
import { voiceTrainingDB } from '@/lib/db';
import { ProgressData, RecordingData } from '@/types/training';

export function useProgress() {
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 進捗データの読み込み
  const loadProgress = useCallback(async (days: number = 7) => {
    try {
      setIsLoading(true);
      const data = await voiceTrainingDB.getRecentProgress(days);
      setProgressData(data);
    } catch (err) {
      console.error('[Progress] Failed to load:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 録音から進捗データを更新
  const updateProgressFromRecording = useCallback(async (recording: RecordingData) => {
    try {
      const date = recording.createdAt.toISOString().split('T')[0];

      // 既存の進捗データを取得
      const existingProgress = progressData.find((p) => p.date === date);

      if (existingProgress) {
        // 平均を再計算
        const newSessionCount = existingProgress.sessionCount + 1;
        const newProgress: ProgressData = {
          date,
          sessionCount: newSessionCount,
          averagePitch:
            recording.averagePitch
              ? (existingProgress.averagePitch * existingProgress.sessionCount + recording.averagePitch) /
                newSessionCount
              : existingProgress.averagePitch,
          averageF1:
            recording.averageF1
              ? (existingProgress.averageF1 * existingProgress.sessionCount + recording.averageF1) /
                newSessionCount
              : existingProgress.averageF1,
          averageF2:
            recording.averageF2
              ? (existingProgress.averageF2 * existingProgress.sessionCount + recording.averageF2) /
                newSessionCount
              : existingProgress.averageF2,
          totalDuration: existingProgress.totalDuration + recording.duration,
          goalId: recording.goalId,
        };

        await voiceTrainingDB.saveProgress(newProgress);
        setProgressData((prev) =>
          prev.map((p) => (p.date === date ? newProgress : p))
        );
      } else {
        // 新規作成
        const newProgress: ProgressData = {
          date,
          sessionCount: 1,
          averagePitch: recording.averagePitch || 0,
          averageF1: recording.averageF1 || 0,
          averageF2: recording.averageF2 || 0,
          totalDuration: recording.duration,
          goalId: recording.goalId,
        };

        await voiceTrainingDB.saveProgress(newProgress);
        setProgressData((prev) => [...prev, newProgress].sort((a, b) => a.date.localeCompare(b.date)));
      }

      console.log('[Progress] Updated from recording');
    } catch (err) {
      console.error('[Progress] Failed to update:', err);
    }
  }, [progressData]);

  // 初回読み込み
  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  return {
    progressData,
    isLoading,
    loadProgress,
    updateProgressFromRecording,
  };
}
