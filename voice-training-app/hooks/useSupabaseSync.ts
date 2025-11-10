import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { RecordingData, ProgressData } from '@/types/training';

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

export function useSupabaseSync() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);

  // 録音データをSupabaseに同期
  const syncRecording = useCallback(async (recording: RecordingData, retries = 3) => {
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      // 1. 音声ファイルをSupabase Storageにアップロード
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('recordings')
        .upload(`${recording.id}.webm`, recording.blob, {
          contentType: 'audio/webm',
          upsert: true,
        });

      if (uploadError) {
        // ストレージエラーの詳細メッセージ
        throw new Error(`ストレージアップロード失敗: ${uploadError.message}`);
      }

      // 2. メタデータをPostgreSQLに保存
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        throw new Error(`認証エラー: ${userError.message}`);
      }
      if (!userData.user) {
        throw new Error('ユーザーがログインしていません');
      }

      const { error: dbError } = await supabase.from('recordings').insert({
        id: recording.id,
        user_id: userData.user.id,
        duration: recording.duration,
        average_pitch: recording.averagePitch,
        average_f1: recording.averageF1,
        average_f2: recording.averageF2,
        goal_id: recording.goalId,
        audio_url: uploadData.path,
      });

      if (dbError) {
        throw new Error(`データベース保存失敗: ${dbError.message}`);
      }

      setSyncStatus('success');
      console.log('[SupabaseSync] Recording synced successfully:', recording.id);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '不明なエラー';
      console.error('[SupabaseSync] Error:', errorMessage);

      // リトライロジック
      if (retries > 0 && errorMessage.includes('network')) {
        console.log(`[SupabaseSync] Retrying... (${retries} attempts left)`);
        await new Promise((resolve) => setTimeout(resolve, 1000)); // 1秒待機
        return syncRecording(recording, retries - 1);
      }

      setSyncStatus('error');
      setSyncError(errorMessage);
    }
  }, []);

  // 進捗データをSupabaseに同期
  const syncProgress = useCallback(async (progress: ProgressData, retries = 3) => {
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) {
        throw new Error(`認証エラー: ${userError.message}`);
      }
      if (!userData.user) {
        throw new Error('ユーザーがログインしていません');
      }

      const { error } = await supabase.from('progress').upsert({
        user_id: userData.user.id,
        date: progress.date,
        session_count: progress.sessionCount,
        average_pitch: progress.averagePitch,
        average_f1: progress.averageF1,
        average_f2: progress.averageF2,
        total_duration: progress.totalDuration,
      });

      if (error) {
        throw new Error(`進捗データ保存失敗: ${error.message}`);
      }

      setSyncStatus('success');
      console.log('[SupabaseSync] Progress synced successfully:', progress.date);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '不明なエラー';
      console.error('[SupabaseSync] Error:', errorMessage);

      // リトライロジック
      if (retries > 0 && errorMessage.includes('network')) {
        console.log(`[SupabaseSync] Retrying... (${retries} attempts left)`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return syncProgress(progress, retries - 1);
      }

      setSyncStatus('error');
      setSyncError(errorMessage);
    }
  }, []);

  // Supabaseから録音データを取得
  const fetchRecordings = useCallback(async (): Promise<RecordingData[]> => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('recordings')
        .select('*')
        .eq('user_id', userData.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Blobデータは取得できないため、URLのみ返す
      // 実際の再生時にStorage URLから取得する
      return data.map((r) => ({
        id: r.id,
        blob: new Blob(), // プレースホルダー
        duration: r.duration,
        averagePitch: r.average_pitch,
        averageF1: r.average_f1,
        averageF2: r.average_f2,
        goalId: r.goal_id,
        createdAt: new Date(r.created_at),
      }));
    } catch (err) {
      console.error('[SupabaseSync] Fetch error:', err);
      return [];
    }
  }, []);

  // Supabaseから進捗データを取得
  const fetchProgress = useCallback(
    async (startDate: string, endDate: string): Promise<ProgressData[]> => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) {
          throw new Error('User not authenticated');
        }

        const { data, error } = await supabase
          .from('progress')
          .select('*')
          .eq('user_id', userData.user.id)
          .gte('date', startDate)
          .lte('date', endDate)
          .order('date', { ascending: true });

        if (error) throw error;

        return data.map((p) => ({
          date: p.date,
          sessionCount: p.session_count,
          averagePitch: p.average_pitch,
          averageF1: p.average_f1,
          averageF2: p.average_f2,
          totalDuration: p.total_duration,
        }));
      } catch (err) {
        console.error('[SupabaseSync] Fetch error:', err);
        return [];
      }
    },
    []
  );

  return {
    syncStatus,
    syncError,
    syncRecording,
    syncProgress,
    fetchRecordings,
    fetchProgress,
  };
}
