import { create } from 'zustand';
import type { DemoMetrics, ActivityEvent } from '../data/demoEngine';

export type ThemePreference = 'light' | 'dark' | 'system';

interface DemoState {
  isDemoMode: boolean;
  metrics: DemoMetrics | null;
  activityFeed: ActivityEvent[];

  enableDemo: () => void;
  disableDemo: () => void;
  setMetrics: (m: DemoMetrics) => void;
  setActivityFeed: (feed: ActivityEvent[]) => void;
  prependActivity: (event: ActivityEvent) => void;
}

export const useDemoStore = create<DemoState>((set) => ({
  isDemoMode: false,
  metrics: null,
  activityFeed: [],

  enableDemo: () => set({ isDemoMode: true }),
  disableDemo: () => set({ isDemoMode: false }),
  setMetrics: (metrics) => set({ metrics }),
  setActivityFeed: (activityFeed) => set({ activityFeed }),
  prependActivity: (event) =>
    set((s) => ({ activityFeed: [event, ...s.activityFeed].slice(0, 20) })),
}));
