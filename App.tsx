import React, { useEffect } from 'react';
import { Platform, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import AppNavigator from './src/navigation/AppNavigator';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { useDemoEngine } from './src/hooks/useDemoEngine';
import { useDemoStore } from './src/store/demoStore';
import { useAuthStore } from './src/store/authStore';
import { DEMO_USER } from './src/data/mobileDemo';

function AppInner(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const { enableDemo } = useDemoStore();
  const { setUser, setTokens } = useAuthStore();

  // Auto-enable demo on web when ?demo=true or pathname includes /dashboard
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const pathname = window.location.pathname;
      if (params.get('demo') === 'true' || pathname.includes('/dashboard')) {
        enableDemo();
        setUser(DEMO_USER);
        setTokens('demo-access-token', 'demo-refresh-token');
      }
    } catch (_) {}
  }, []);

  useDemoEngine();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={colors.background}
          translucent={false}
        />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function App(): React.JSX.Element {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
