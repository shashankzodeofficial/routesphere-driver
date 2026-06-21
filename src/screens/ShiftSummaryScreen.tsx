import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { formatDuration } from '../services/shiftService';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ShiftSummary'>;

export default function ShiftSummaryScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  // In a real app we'd load the shift by route.params.shiftId
  // Preview uses hardcoded summary values to demonstrate the screen
  const summary = {
    working_minutes: 487,
    break_minutes: 53,
    overtime_minutes: 7,
    late_by_minutes: 0,
    attendance_status: 'present' as const,
    breaks_count: 2,
  };

  const efficiency = Math.min(100, Math.round((summary.working_minutes / (8 * 60)) * 100));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Shift Summary</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Trophy card */}
        <View style={styles.trophyCard}>
          <Text style={styles.trophyIcon}>
            {summary.attendance_status === 'present' ? '🎉' : summary.attendance_status === 'late' ? '⏰' : '📋'}
          </Text>
          <Text style={styles.trophyTitle}>
            {summary.attendance_status === 'present' ? 'Great Shift!' :
             summary.attendance_status === 'late'    ? 'Shift Complete'  : 'Shift Ended'}
          </Text>
          <Text style={styles.trophySub}>
            {summary.attendance_status.replace('_', ' ').toUpperCase()} · {efficiency}% Utilisation
          </Text>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatBox label="Time Worked"   value={formatDuration(summary.working_minutes)} color={colors.success} icon="⏱" colors={colors} />
          <StatBox label="Break Time"    value={formatDuration(summary.break_minutes)}   color={colors.warning} icon="☕" colors={colors} />
          <StatBox label="Overtime"      value={summary.overtime_minutes > 0 ? formatDuration(summary.overtime_minutes) : 'None'} color={summary.overtime_minutes > 0 ? colors.error : colors.textMuted} icon="🔥" colors={colors} />
          <StatBox label="Breaks Taken"  value={String(summary.breaks_count)}            color={colors.info}    icon="⏸" colors={colors} />
        </View>

        {/* Efficiency bar */}
        <View style={styles.effCard}>
          <View style={styles.effHeader}>
            <Text style={styles.effLabel}>Shift Efficiency</Text>
            <Text style={[styles.effPct, { color: efficiency >= 90 ? colors.success : efficiency >= 70 ? colors.warning : colors.error }]}>
              {efficiency}%
            </Text>
          </View>
          <View style={styles.effTrack}>
            <View style={[styles.effFill, {
              width: `${efficiency}%` as any,
              backgroundColor: efficiency >= 90 ? colors.success : efficiency >= 70 ? colors.warning : colors.error,
            }]} />
          </View>
          <Text style={styles.effSub}>Based on 8-hour scheduled shift</Text>
        </View>

        {/* Late / overtime notices */}
        {summary.late_by_minutes > 0 && (
          <View style={[styles.notice, { borderColor: colors.warning, backgroundColor: colors.warningLight }]}>
            <Text style={styles.noticeIcon}>⏰</Text>
            <Text style={[styles.noticeText, { color: colors.warning }]}>
              Arrived {formatDuration(summary.late_by_minutes)} late today. Marked in your attendance.
            </Text>
          </View>
        )}
        {summary.overtime_minutes > 0 && (
          <View style={[styles.notice, { borderColor: colors.error, backgroundColor: colors.errorLight }]}>
            <Text style={styles.noticeIcon}>🔥</Text>
            <Text style={[styles.noticeText, { color: colors.error }]}>
              {formatDuration(summary.overtime_minutes)} overtime recorded. Your supervisor has been notified.
            </Text>
          </View>
        )}

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.historyBtn} onPress={() => navigation.navigate('AttendanceHistory')} activeOpacity={0.85}>
          <Text style={styles.historyBtnText}>View Attendance History</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.navigate('Dashboard')} activeOpacity={0.85}>
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function StatBox({ label, value, color, icon, colors }: { label: string; value: string; color: string; icon: string; colors: ThemeColors }): React.JSX.Element {
  const s = useMemo(() => StyleSheet.create({
    box: { flex: 1, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, padding: 14, alignItems: 'center' as const, gap: 4 },
    icon: { fontSize: 22 },
    value: { fontSize: 17, fontWeight: '900' as const },
    label: { fontSize: 10, color: colors.textMuted, fontWeight: '600' as const, textAlign: 'center' as const, textTransform: 'uppercase' as const },
  }), [colors]);
  return (
    <View style={[s.box, { borderColor: color + '40' }]}>
      <Text style={s.icon}>{icon}</Text>
      <Text style={[s.value, { color }]}>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.border, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 16 },
  trophyCard: { backgroundColor: c.card, borderRadius: 20, padding: 28, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.border },
  trophyIcon: { fontSize: 52 },
  trophyTitle: { fontSize: 24, fontWeight: '900', color: c.textPrimary },
  trophySub: { fontSize: 13, color: c.textSecondary, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  effCard: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border, gap: 10 },
  effHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  effLabel: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  effPct: { fontSize: 20, fontWeight: '900' },
  effTrack: { height: 10, backgroundColor: c.surfaceElevated, borderRadius: 5, overflow: 'hidden' },
  effFill: { height: '100%', borderRadius: 5 },
  effSub: { fontSize: 11, color: c.textMuted },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 12, padding: 14, borderWidth: 1, alignItems: 'flex-start' },
  noticeIcon: { fontSize: 18 },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  footer: { padding: 16, paddingBottom: 28, gap: 10, borderTopWidth: 1, borderTopColor: c.border },
  historyBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center', backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: c.border },
  historyBtnText: { fontSize: 15, fontWeight: '700', color: c.textSecondary },
  doneBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  doneBtnText: { fontSize: 16, fontWeight: '800', color: c.textInverse },
});
