// ─── ThemeColors contract ────────────────────────────────────────────────────
export interface ThemeColors {
  primary: string; primaryDark: string; primaryLight: string;
  background: string; surface: string; surfaceElevated: string; card: string;
  textPrimary: string; textSecondary: string; textMuted: string; textInverse: string;
  success: string; successLight: string;
  warning: string; warningLight: string;
  error: string; errorLight: string;
  info: string; infoLight: string;
  offline: string; offlineBg: string;
  delivered: string; pending: string; exception: string; attempted: string;
  border: string; borderLight: string;
  overlay: string; overlayLight: string;
  transparent: string; white: string; black: string;
  textOnPrimary: string; inputBackground: string; inputBorder: string; divider: string;
  isDark: boolean;
}

// ─── Dark theme (original RouteSphere palette) ───────────────────────────────
export const darkColors: ThemeColors = {
  primary: '#F5A623', primaryDark: '#D4881A', primaryLight: '#FFD08A',
  background: '#0D1117', surface: '#161B22', surfaceElevated: '#1F2937', card: '#1A2332',
  textPrimary: '#FFFFFF', textSecondary: '#8B949E', textMuted: '#4A5568', textInverse: '#0D1117',
  success: '#3FB950', successLight: 'rgba(63,185,80,0.12)',
  warning: '#D29922', warningLight: 'rgba(210,153,34,0.12)',
  error: '#F85149', errorLight: 'rgba(248,81,73,0.12)',
  info: '#58A6FF', infoLight: 'rgba(88,166,255,0.12)',
  offline: '#F85149', offlineBg: 'rgba(248,81,73,0.15)',
  delivered: '#3FB950', pending: '#F5A623', exception: '#F85149', attempted: '#D29922',
  border: '#21262D', borderLight: '#30363D',
  overlay: 'rgba(0,0,0,0.6)', overlayLight: 'rgba(0,0,0,0.3)',
  transparent: 'transparent', white: '#FFFFFF', black: '#000000',
  textOnPrimary: '#0D1117', inputBackground: '#1F2937', inputBorder: '#30363D', divider: '#21262D',
  isDark: true,
};

// ─── Light theme (professional logistics SaaS palette) ───────────────────────
export const lightColors: ThemeColors = {
  primary: '#E8930A', primaryDark: '#C47808', primaryLight: '#FFD08A',
  background: '#F8FAFC', surface: '#FFFFFF', surfaceElevated: '#F1F5F9', card: '#FFFFFF',
  textPrimary: '#0F172A', textSecondary: '#64748B', textMuted: '#94A3B8', textInverse: '#FFFFFF',
  success: '#16A34A', successLight: 'rgba(22,163,74,0.10)',
  warning: '#B45309', warningLight: 'rgba(180,83,9,0.10)',
  error: '#DC2626', errorLight: 'rgba(220,38,38,0.10)',
  info: '#2563EB', infoLight: 'rgba(37,99,235,0.10)',
  offline: '#DC2626', offlineBg: 'rgba(220,38,38,0.08)',
  delivered: '#16A34A', pending: '#E8930A', exception: '#DC2626', attempted: '#B45309',
  border: '#E2E8F0', borderLight: '#F1F5F9',
  overlay: 'rgba(0,0,0,0.5)', overlayLight: 'rgba(0,0,0,0.2)',
  transparent: 'transparent', white: '#FFFFFF', black: '#000000',
  textOnPrimary: '#FFFFFF', inputBackground: '#F8FAFC', inputBorder: '#CBD5E1', divider: '#E2E8F0',
  isDark: false,
};

// Legacy alias — files not yet updated to useTheme() get dark theme
export const Colors = darkColors;

export const Gradients = {
  primary: ['#F5A623', '#D4881A'],
  surface: ['#1A2332', '#0D1117'],
  success: ['#3FB950', '#2EA043'],
};
