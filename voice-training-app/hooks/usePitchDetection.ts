import { useState, useEffect, useCallback, useRef } from 'react';
import Pitchfinder from 'pitchfinder';

export interface PitchData {
  frequency: number | null;
  note: string | null;
  cents: number | null;
}

const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// 周波数からノート名を計算
function frequencyToNote(frequency: number): { note: string; cents: number } {
  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
  const noteIndex = Math.round(noteNum) + 69;
  const cents = Math.round((noteNum - Math.round(noteNum)) * 100);
  const octave = Math.floor(noteIndex / 12) - 1;
  const note = noteNames[noteIndex % 12] + octave;
  return { note, cents };
}

export function usePitchDetection(
  analyser: AnalyserNode | null,
  audioContext: AudioContext | null
) {
  const [pitchData, setPitchData] = useState<PitchData>({
    frequency: null,
    note: null,
    cents: null,
  });

  const animationFrameRef = useRef<number | undefined>(undefined);
  const detectorRef = useRef<ReturnType<typeof Pitchfinder.YIN> | null>(null);

  const detectPitch = useCallback(() => {
    if (!analyser || !audioContext) {
      return;
    }

    const bufferLength = analyser.fftSize;
    const buffer = new Float32Array(bufferLength);
    analyser.getFloatTimeDomainData(buffer);

    // YINアルゴリズムでピッチ検出
    if (!detectorRef.current) {
      detectorRef.current = Pitchfinder.YIN({
        sampleRate: audioContext.sampleRate,
        threshold: 0.1, // 感度調整（0.1 = 高感度）
      });
    }

    const frequency = detectorRef.current(buffer);

    if (frequency && frequency > 50 && frequency < 1500) {
      // 人間の声の範囲に制限（基音周波数: 85-1400Hz程度）
      const { note, cents } = frequencyToNote(frequency);
      setPitchData({
        frequency: Math.round(frequency * 10) / 10,
        note,
        cents,
      });
    } else {
      setPitchData({
        frequency: null,
        note: null,
        cents: null,
      });
    }

    animationFrameRef.current = requestAnimationFrame(detectPitch);
  }, [analyser, audioContext]);

  useEffect(() => {
    if (analyser && audioContext) {
      detectPitch();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [analyser, audioContext, detectPitch]);

  return pitchData;
}
