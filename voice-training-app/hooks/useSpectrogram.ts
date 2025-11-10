import { useEffect, useRef, useState } from 'react';

// audioMotion-analyzerの型定義
interface AudioMotionAnalyzerModule {
  default: new (container: HTMLElement, options: AudioMotionOptions) => AudioMotionAnalyzerInstance;
}

interface AudioMotionOptions {
  audioCtx: AudioContext;
  mode: number;
  barSpace: number;
  bgAlpha: number;
  fillAlpha: number;
  gradient: string;
  height: number;
  lineWidth: number;
  maxDecibels: number;
  maxFreq: number;
  minDecibels: number;
  minFreq: number;
  reflexAlpha: number;
  reflexBright: number;
  reflexFit: boolean;
  reflexRatio: number;
  showBgColor: boolean;
  showPeaks: boolean;
  showScaleX: boolean;
  showScaleY: boolean;
  smoothing: number;
  overlay: boolean;
}

interface AudioMotionAnalyzerInstance {
  connectInput(source: AudioNode): void;
  disconnectInput(): void;
}

let AudioMotionAnalyzer: AudioMotionAnalyzerModule['default'] | null = null;

export function useSpectrogram(
  audioContext: AudioContext | null,
  stream: MediaStream | null,
  containerRef: React.RefObject<HTMLDivElement | null>
) {
  const [isReady, setIsReady] = useState(false);
  const analyzerInstanceRef = useRef<AudioMotionAnalyzerInstance | null>(null);

  // audioMotion-analyzerのロード
  useEffect(() => {
    const loadAudioMotion = async () => {
      try {
        // @ts-ignore - audiomotion-analyzer may not have complete type definitions
        const module: AudioMotionAnalyzerModule = await import('audiomotion-analyzer');
        AudioMotionAnalyzer = module.default;
        setIsReady(true);
      } catch (err) {
        console.error('[AudioMotion] Failed to load:', err);
      }
    };

    loadAudioMotion();
  }, []);

  // スペクトログラムの初期化
  useEffect(() => {
    if (!isReady || !audioContext || !stream || !containerRef.current || !AudioMotionAnalyzer) {
      return;
    }

    try {
      // audioMotion-analyzerのインスタンス作成
      if (!analyzerInstanceRef.current) {
        analyzerInstanceRef.current = new AudioMotionAnalyzer(containerRef.current, {
          audioCtx: audioContext,
          mode: 5, // 1/6th octave bands
          barSpace: 0.5,
          bgAlpha: 0.7,
          fillAlpha: 0.6,
          gradient: 'prism',
          height: 300,
          lineWidth: 1.5,
          maxDecibels: -25,
          maxFreq: 8000,
          minDecibels: -85,
          minFreq: 50,
          reflexAlpha: 0.25,
          reflexBright: 1,
          reflexFit: true,
          reflexRatio: 0.3,
          showBgColor: true,
          showPeaks: true,
          showScaleX: true,
          showScaleY: true,
          smoothing: 0.7,
          overlay: true,
        });

        // MediaStreamを接続
        const source = audioContext.createMediaStreamSource(stream);
        analyzerInstanceRef.current.connectInput(source);

        console.log('[AudioMotion] Initialized successfully');
      }
    } catch (err) {
      console.error('[AudioMotion] Initialization error:', err);
    }

    // クリーンアップ
    return () => {
      if (analyzerInstanceRef.current) {
        try {
          analyzerInstanceRef.current.disconnectInput();
          analyzerInstanceRef.current = null;
        } catch (err) {
          console.error('[AudioMotion] Cleanup error:', err);
        }
      }
    };
  }, [isReady, audioContext, stream]); // containerRefは依存配列から削除（Refオブジェクトは再生成されない）

  return { isReady };
}
