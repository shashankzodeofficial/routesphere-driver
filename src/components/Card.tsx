import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, type ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export function Card({ children, style, onPress }: CardProps): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (onPress) {
    return (
      <TouchableOpacity style={[styles.card, style]} onPress={onPress} activeOpacity={0.75}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const config = getStatusConfig(status, colors);
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

function getStatusConfig(status: string, colors: ThemeColors): { label: string; color: string; bg: string } {
  switch (status) {
    case 'delivered': return { label: 'Delivered', color: colors.success, bg: colors.successLight };
    case 'out_for_delivery': return { label: 'On Route', color: colors.info, bg: colors.infoLight };
    case 'exception': return { label: 'Exception', color: colors.error, bg: colors.errorLight };
    case 'attempted': return { label: 'Attempted', color: colors.warning, bg: colors.warningLight };
    case 'returned_to_hub': return { label: 'Returned', color: colors.textSecondary, bg: colors.surfaceElevated };
    case 'cod': return { label: 'COD', color: colors.warning, bg: colors.warningLight };
    case 'prepaid': return { label: 'Prepaid', color: colors.success, bg: colors.successLight };
    default: return { label: status, color: colors.textSecondary, bg: colors.surfaceElevated };
  }
}

interface SectionHeaderProps {
  title: string;
  action?: { label: string; onPress: () => void };
}

export function SectionHeader({ title, action }: SectionHeaderProps): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={action.onPress}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: c.textSecondary, letterSpacing: 0.8, textTransform: 'uppercase' },
  sectionAction: { fontSize: 13, color: c.primary, fontWeight: '600' },
});
