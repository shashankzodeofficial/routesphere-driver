import React, { useMemo } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  style?: ViewStyle;
}

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  loading = false,
  icon,
  style,
}: ButtonProps): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.textInverse : colors.primary} size="small" />
      ) : (
        <>
          {icon && <Text style={[styles.icon, styles[`iconColor_${variant}`]]}>{icon}</Text>}
          <Text style={[styles.label, styles[`labelColor_${variant}`], size === 'sm' && styles.labelSm]}>
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 8,
  },
  size_sm: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  size_md: { paddingHorizontal: 20, paddingVertical: 14 },
  size_lg: { paddingHorizontal: 24, paddingVertical: 18 },
  variant_primary: { backgroundColor: c.primary },
  variant_secondary: { backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: c.border },
  variant_danger: { backgroundColor: c.error },
  variant_ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.border },
  disabled: { opacity: 0.45 },
  label: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  labelSm: { fontSize: 14 },
  labelColor_primary: { color: c.textInverse },
  labelColor_secondary: { color: c.textPrimary },
  labelColor_danger: { color: c.white },
  labelColor_ghost: { color: c.textPrimary },
  icon: { fontSize: 16 },
  iconColor_primary: { color: c.textInverse },
  iconColor_secondary: { color: c.textPrimary },
  iconColor_danger: { color: c.white },
  iconColor_ghost: { color: c.textPrimary },
});
