import { create } from 'zustand';

export type ThemePreference = 'light' | 'dark' | 'system';

interface SettingsState {
  themePreference: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

// In-memory store — no native persistence needed for Expo Go
export const useSettingsStore = create<SettingsState>((set) => ({
  themePreference: 'system',
  setTheme: (theme) => set({ themePreference: theme }),
}));
