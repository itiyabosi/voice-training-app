'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useAudioInput } from '@/hooks/useAudioInput';

interface AudioContextValue {
  isRecording: boolean;
  isSupported: boolean;
  error: string | null;
  startRecording: () => void;
  stopRecording: () => void;
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;
  stream: MediaStream | null;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioState = useAudioInput();

  return (
    <AudioContext.Provider value={audioState}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within AudioProvider');
  }
  return context;
}
