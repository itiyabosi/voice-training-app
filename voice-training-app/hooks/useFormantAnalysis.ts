import { useState, useEffect, useCallback, useRef } from 'react';

export interface FormantData {
  f1: number | null;
  f2: number | null;
  f3: number | null;
}

// formantanalyzerの型定義（外部ライブラリのため動的import）
let FormantAnalyzer: any = null;

export function useFormantAnalysis(
  analyser: AnalyserNode | null,
  audioContext: AudioContext | null
) {
  const [formantData, setFormantData] = useState<FormantData>({
    f1: null,
    f2: null,
    f3: null,
  });

  const [isReady, setIsReady] = useState(false);
  const animationFrameRef = useRef<number>();
  const analyzerInstanceRef = useRef<any>(null);

  // formantanalyzerのロード
  useEffect(() => {
    const loadFormantAnalyzer = async () => {
      try {
        const module = await import('formantanalyzer');
        FormantAnalyzer = module.default || module;
        setIsReady(true);
      } catch (err) {
        console.error('[FormantAnalyzer] Failed to load:', err);
      }
    };

    loadFormantAnalyzer();
  }, []);

  const analyzeFormants = useCallback(() => {
    if (!analyser || !audioContext || !FormantAnalyzer || !isReady) {
      return;
    }

    try {
      const bufferLength = analyser.fftSize;
      const buffer = new Float32Array(bufferLength);
      analyser.getFloatTimeDomainData(buffer);

      // formantanalyzerインスタンスの作成（初回のみ）
      if (!analyzerInstanceRef.current) {
        analyzerInstanceRef.current = new FormantAnalyzer(audioContext.sampleRate);
      }

      // フォルマント分析を実行
      const formants = analyzerInstanceRef.current.process(buffer);

      if (formants && formants.length >= 3) {
        setFormantData({
          f1: formants[0] ? Math.round(formants[0]) : null,
          f2: formants[1] ? Math.round(formants[1]) : null,
          f3: formants[2] ? Math.round(formants[2]) : null,
        });
      }
    } catch (err) {
      console.error('[FormantAnalyzer] Analysis error:', err);
    }

    animationFrameRef.current = requestAnimationFrame(analyzeFormants);
  }, [analyser, audioContext, isReady]);

  useEffect(() => {
    if (analyser && audioContext && isReady) {
      analyzeFormants();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [analyser, audioContext, isReady, analyzeFormants]);

  return formantData;
}
