import { useState, useCallback, useRef } from 'react';
import { RecordingData } from '@/types/training';
import { voiceTrainingDB } from '@/lib/db';

interface RecordingMetrics {
  pitchSum: number;
  pitchCount: number;
  f1Sum: number;
  f1Count: number;
  f2Sum: number;
  f2Count: number;
}

export function useRecording(
  stream: MediaStream | null,
  currentPitch: number | null,
  currentF1: number | null,
  currentF2: number | null,
  goalId: string | null
) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState<RecordingData[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const metricsRef = useRef<RecordingMetrics>({
    pitchSum: 0,
    pitchCount: 0,
    f1Sum: 0,
    f1Count: 0,
    f2Sum: 0,
    f2Count: 0,
  });
  const startTimeRef = useRef<number>(0);
  const metricsIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 録音開始
  const startRecording = useCallback(async () => {
    if (!stream) {
      alert('マイクが接続されていません');
      return;
    }

    try {
      // MediaRecorderの作成
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      chunksRef.current = [];
      metricsRef.current = {
        pitchSum: 0,
        pitchCount: 0,
        f1Sum: 0,
        f1Count: 0,
        f2Sum: 0,
        f2Count: 0,
      };

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' });
        const duration = (Date.now() - startTimeRef.current) / 1000;

        const metrics = metricsRef.current;
        const averagePitch = metrics.pitchCount > 0 ? metrics.pitchSum / metrics.pitchCount : null;
        const averageF1 = metrics.f1Count > 0 ? metrics.f1Sum / metrics.f1Count : null;
        const averageF2 = metrics.f2Count > 0 ? metrics.f2Sum / metrics.f2Count : null;

        const recording: RecordingData = {
          id: `recording-${Date.now()}`,
          blob,
          duration,
          averagePitch: averagePitch ? Math.round(averagePitch * 10) / 10 : null,
          averageF1: averageF1 ? Math.round(averageF1) : null,
          averageF2: averageF2 ? Math.round(averageF2) : null,
          goalId,
          createdAt: new Date(),
        };

        // IndexedDBに保存
        try {
          await voiceTrainingDB.saveRecording(recording);
          setRecordings((prev) => [...prev, recording]);
          console.log('[Recording] Saved to IndexedDB:', recording);
        } catch (err) {
          console.error('[Recording] Failed to save to IndexedDB:', err);
          alert('録音の保存に失敗しました');
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      startTimeRef.current = Date.now();

      // メトリクスの収集（500msごと）
      metricsIntervalRef.current = setInterval(() => {
        if (currentPitch) {
          metricsRef.current.pitchSum += currentPitch;
          metricsRef.current.pitchCount += 1;
        }
        if (currentF1) {
          metricsRef.current.f1Sum += currentF1;
          metricsRef.current.f1Count += 1;
        }
        if (currentF2) {
          metricsRef.current.f2Sum += currentF2;
          metricsRef.current.f2Count += 1;
        }
      }, 500);

      mediaRecorder.start();
      setIsRecording(true);
      console.log('[Recording] Started');
    } catch (err) {
      console.error('[Recording] Failed to start:', err);
      alert('録音の開始に失敗しました');
    }
  }, [stream, currentPitch, currentF1, currentF2, goalId]);

  // 録音停止
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
        metricsIntervalRef.current = null;
      }

      mediaRecorderRef.current.stop();
      setIsRecording(false);
      console.log('[Recording] Stopped');
    }
  }, [isRecording]);

  // 録音削除
  const deleteRecording = useCallback((id: string) => {
    setRecordings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return {
    isRecording,
    recordings,
    startRecording,
    stopRecording,
    deleteRecording,
  };
}
