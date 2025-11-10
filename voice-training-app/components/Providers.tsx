'use client';

import { GoalProvider } from '@/contexts/GoalContext';
import { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  return <GoalProvider>{children}</GoalProvider>;
}
