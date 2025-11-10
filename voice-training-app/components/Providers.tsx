'use client';

import { GoalProvider } from '@/contexts/GoalContext';
import { AudioProvider } from '@/contexts/AudioContext';
import { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AudioProvider>
      <GoalProvider>{children}</GoalProvider>
    </AudioProvider>
  );
}
