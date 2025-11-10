import { useState, useEffect, useCallback, useRef } from 'react';

export interface AudioInputState {
  isRecording: boolean;
  isSupported: boolean;
  error: string | null;
  audioContext: AudioContext | null;
  analyser: AnalyserNode | null;
  stream: MediaStream | null;
}

export function useAudioInput() {
  const [state, setState] = useState<AudioInputState>({
    isRecording: false,
    isSupported: typeof window !== 'undefined' && 'mediaDevices' in navigator,
    error: null,
    audioContext: null,
    analyser: null,
    stream: null,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const isRecordingRef = useRef<boolean>(false);

  // Safari対応: AudioContextの再開処理
  const resumeAudioContext = useCallback(async (context: AudioContext) => {
    if (context.state === 'suspended') {
      try {
        await context.resume();
        console.log('[AudioContext] Resumed successfully');
      } catch (err) {
        console.error('[AudioContext] Failed to resume:', err);
        throw err;
      }
    }
  }, []);

  // マイク入力の開始
  const startRecording = useCallback(async () => {
    if (!state.isSupported) {
      setState(prev => ({ ...prev, error: 'このブラウザはマイク入力に対応していません' }));
      return;
    }

    try {
      // AudioContextの作成（Safari対応: 48kHzサンプルレート）
      const context = new AudioContext({
        sampleRate: 48000,
        latencyHint: 'interactive',
      });
      audioContextRef.current = context;

      // Safari対応: ユーザーアクション後にAudioContextを再開
      await resumeAudioContext(context);

      // マイク入力の取得
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false, // 音声分析のため無効化
          sampleRate: 48000,
        },
        video: false,
      });
      streamRef.current = mediaStream;

      // AnalyserNodeの作成
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      // マイク入力をAnalyserに接続
      const source = context.createMediaStreamSource(mediaStream);
      sourceRef.current = source;
      source.connect(analyser);

      // デバイス消音モードの検出（iOS対応）
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        console.warn('[iOS] デバイスが消音モードの場合、音声入力が機能しない可能性があります');
      }

      isRecordingRef.current = true;
      setState(prev => ({
        ...prev,
        isRecording: true,
        error: null,
        audioContext: context,
        analyser,
        stream: mediaStream,
      }));

      console.log('[AudioInput] Started successfully', {
        sampleRate: context.sampleRate,
        state: context.state,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'マイク入力の開始に失敗しました';
      console.error('[AudioInput] Failed to start:', err);
      setState(prev => ({ ...prev, error: errorMessage, isRecording: false }));
    }
  }, [state.isSupported, resumeAudioContext]);

  // マイク入力の停止
  const stopRecording = useCallback(() => {
    // MediaStreamの停止
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // AudioNodeの切断
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // AudioContextのクローズ
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    isRecordingRef.current = false;

    setState(prev => ({
      ...prev,
      isRecording: false,
      audioContext: null,
      analyser: null,
      stream: null,
    }));

    console.log('[AudioInput] Stopped');
  }, []);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (isRecordingRef.current) {
        // MediaStreamの停止
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
        // AudioNodeの切断
        if (sourceRef.current) {
          sourceRef.current.disconnect();
        }
        // AudioContextのクローズ
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
      }
    };
  }, []); // 依存配列を空にしてマウント/アンマウント時のみ実行

  return {
    ...state,
    startRecording,
    stopRecording,
    analyser: analyserRef.current,
    audioContext: audioContextRef.current,
  };
}
