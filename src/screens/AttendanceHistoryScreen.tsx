import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { getAttendanceHistory, getWeeklySummary, formatDuration } from '../services/shiftService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { AttendanceRecord, AttendanceStatus, WorkingHoursSummary } from '../types';

const STATUS_ICON: Record<AttendanceStatus, string> = {
  present:  '✓',
  absent:   '✕',
  late:     '⏰',
  half_day: '½',
  leave:    '🏖',
};

export default function AttendanceHistoryScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const STATUS_COLOR: Record<AttendanceStatus, string> = {
    present:  colors.success,
    absent:   colors.error,
    late:     colors.warning,
    half_day: colors.info,
    leave:    colors.textMuted,
  };

  const [records, setRecords]   = useState<AttendanceRecord[]>([]);
  const [summary, setSummary]   = useState<WorkingHoursSummary | null>(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (isRefresh = false) => {
    if (!user) return;
    if (isRefresh) setRefreshing(true);
    const [recs, sum] = await Promise.all([
      getAttendanceHistory(user.id),
      getWeeklySummary(user.id),
    ]);
    setRecords(recs);
    setSummary(sum);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []);

  const totalWorkedMins = records.reduce((s, r) => s + r.working_hours * 60, 0);
  const totalOTMins     = records.reduce((s, r) => s + r.overtime_hours * 60, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Attendance History</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
      >
        {/* Weekly summary */}
        {summary && (
          <View style={styles.weekCard}>
            <Text style={styles.weekTitle}>This Week</Text>
            <Text style={styles.weekSub}>{summary.week_start} – {summary.week_end}</Text>
            <View style={styles.weekGrid}>
              <WeekStat label="Present" value={String(summary.days_present)} color={colors.success} colors={colors} />
              <WeekStat label="Absent"  value={String(summary.days_absent)}  color={colors.error} colors={colors} />
              <WeekStat label="Late"    value={String(summary.days_late)}     color={colors.warning} colors={colors} />
              <WeekStat label="Hrs Worked" value={`${summary.total_working_hours.toFixed(1)}h`} color={colors.info} colors={colors} />
              <WeekStat label="Overtime"   value={`${summary.total_overtime_hours.toFixed(1)}h`} color={colors.error} colors={colors} />
            </View>
          </View>
        )}

        {/* Overall totals */}
        {records.length > 0 && (
          <View style={styles.totalsRow}>
            <View style={styles.totalCard}>
              <Text style={styles.totalVal}>{formatDuration(Math.round(totalWorkedMins))}</Text>
              <Text style={styles.totalLabel}>Total Worked</Text>
            </View>
            <View style={styles.totalCard}>
              <Text style={[styles.totalVal, { color: totalOTMins > 0 ? colors.error : colors.textMuted }]}>
                {formatDuration(Math.round(totalOTMins))}
              </Text>
              <Text style={styles.totalLabel}>Overtime</Text>
            </View>
            <View style={styles.totalCard}>
              <Text style={styles.totalVal}>{records.filter(r => r.status === 'present' || r.status === 'late').length}</Text>
              <Text style={styles.totalLabel}>Days Present</Text>
            </View>
          </View>
        )}

        {/* Daily records */}
        <Text style={styles.sectionLabel}>DAILY RECORDS</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
        ) : records.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>No records yet</Text>
            <Text style={styles.emptySub}>Start your first shift to see attendance history here.</Text>
          </View>
        ) : (
          records.map(r => (
            <View key={r.id} style={styles.dayCard}>
              {/* Date + status */}
              <View style={styles.dayHeader}>
                <View style={styles.dayDateBlock}>
                  <Text style={styles.dayDate}>
                    {new Date(r.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[r.status] + '22', borderColor: STATUS_COLOR[r.status] }]}>
                  <Text style={[styles.statusBadgeText, { color: STATUS_COLOR[r.status] }]}>
                    {STATUS_ICON[r.status]} {r.status.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* Time row */}
              {(r.clock_in || r.clock_out) && (
                <View style={styles.timeRow}>
                  {r.clock_in && (
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeLabel}>Clock In</Text>
                      <Text style={styles.timeVal}>{new Date(r.clock_in).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
                    </View>
                  )}
                  {r.clock_out && (
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeLabel}>Clock Out</Text>
                      <Text style={styles.timeVal}>{new Date(r.clock_out).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
                    </View>
                  )}
                  <View style={styles.timeBlock}>
                    <Text style={styles.timeLabel}>Hours</Text>
                    <Text style={[styles.timeVal, { color: colors.success }]}>{r.working_hours.toFixed(1)}h</Text>
                  </View>
                  {r.overtime_hours > 0 && (
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeLabel}>Overtime</Text>
                      <Text style={[styles.timeVal, { color: colors.error }]}>+{r.overtime_hours.toFixed(1)}h</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function WeekStat({ label, value, color, colors }: { label: string; value: string; color: string; colors: ThemeColors }): React.JSX.Element {
  const s = useMemo(() => StyleSheet.create({
    stat: { alignItems: 'center' as const, flex: 1 },
    val: { fontSize: 20, fontWeight: '900' as const },
    label: { fontSize: 10, color: colors.textMuted, fontWeight: '600' as const, textAlign: 'center' as const, marginTop: 2 },
  }), [colors]);
  return (
    <View style={s.stat}>
      <Text style={[s.val, { color }]}>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  weekCard: { backgroundColor: c.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: c.border },
  weekTitle: { fontSize: 16, fontWeight: '800', color: c.textPrimary },
  weekSub: { fontSize: 12, color: c.textMuted, marginTop: 2, marginBottom: 14 },
  weekGrid: { flexDirection: 'row', gap: 4 },
  totalsRow: { flexDirection: 'row', gap: 10 },
  totalCard: { flex: 1, backgroundColor: c.card, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: c.border },
  totalVal: { fontSize: 18, fontWeight: '900', color: c.textPrimary },
  totalLabel: { fontSize: 10, color: c.textMuted, fontWeight: '600', marginTop: 3 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
  emptySub: { fontSize: 13, color: c.textSecondary, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18 },
  dayCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 10 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayDateBlock: {},
  dayDate: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  statusBadge: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  statusBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  timeRow: { flexDirection: 'row', gap: 0 },
  timeBlock: { flex: 1, alignItems: 'center' },
  timeLabel: { fontSize: 10, color: c.textMuted, fontWeight: '600' },
  timeVal: { fontSize: 14, fontWeight: '700', color: c.textPrimary, marginTop: 2 },
});
