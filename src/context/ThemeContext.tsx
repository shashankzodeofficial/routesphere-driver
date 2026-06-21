import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ThemeColors } from '../constants/colors';
import { useSettingsStore, type ThemePreference } from '../store/settingsStore';

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  themePreference: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: darkColors,
  isDark: true,
  themePreference: 'system',
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const systemScheme = useColorScheme();
  const { themePreference, setTheme } = useSettingsStore();

  const { colors, isDark } = useMemo(() => {
    const dark = themePreference === 'system'
      ? systemScheme === 'dark'
      : themePreference === 'dark';
    return { colors: dark ? darkColors : lightColors, isDark: dark };
  }, [themePreference, systemScheme]);

  return (
    <ThemeContext.Provider value={{ colors, isDark, themePreference, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = (): ThemeContextValue => useContext(ThemeContext);
