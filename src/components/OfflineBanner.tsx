import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSyncStore } from '../store/syncStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';

export default function OfflineBanner(): React.JSX.Element | null {
  const { isOnline, pendingCount } = useSyncStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (isOnline && pendingCount === 0) return null;

  return (
    <View style={[styles.banner, isOnline ? styles.syncing : styles.offline]}>
      <Text style={styles.icon}>{isOnline ? '↑' : '✕'}</Text>
      <Text style={styles.text}>
        {isOnline
          ? `Syncing ${pendingCount} pending action${pendingCount !== 1 ? 's' : ''}…`
          : `Offline — ${pendingCount > 0 ? `${pendingCount} action${pendingCount !== 1 ? 's' : ''} queued` : 'All actions saved locally'}`}
      </Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  offline: {
    backgroundColor: c.offlineBg,
    borderBottomColor: c.offline,
    borderBottomWidth: 1,
  },
  syncing: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderBottomColor: c.primary,
    borderBottomWidth: 1,
  },
  icon: { fontSize: 14, color: c.textPrimary },
  text: { fontSize: 12, color: c.textSecondary, flex: 1 },
});
