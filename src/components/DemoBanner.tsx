import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function DemoBanner(): React.JSX.Element {
  const { colors } = useTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.warningLight, borderColor: colors.warning }]}>
      <Text style={[styles.icon]}>🧪</Text>
      <Text style={[styles.label, { color: colors.warning }]}>SAMPLE DATA — Demo Mode Active</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 4,
  },
  icon: { fontSize: 12 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
});
