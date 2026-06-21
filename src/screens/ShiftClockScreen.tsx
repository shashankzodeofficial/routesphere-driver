import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  startShift, endShift, startBreak, endBreak, calcLiveWorking, formatDuration,
} from '../services/shiftService';
import { useAuthStore } from '../store/authStore';
import { useOrdersStore } from '../store/ordersStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ShiftRecord, ShiftStatus } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const STATUS_LABEL: Record<ShiftStatus, string> = {
  not_started: 'Shift Not Started',
  active:      'Shift Active',
  on_break:    'On Break',
  on_lunch:    'Lunch Break',
  ended:       'Shift Ended',
};

function useClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function ShiftClockScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { activeTrip } = useOrdersStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const now = useClock();

  const STATUS_COLOR: Record<ShiftStatus, string> = {
    not_started: colors.textMuted,
    active:      colors.success,
    on_break:    colors.warning,
    on_lunch:    colors.info,
    ended:       colors.textSecondary,
  };

  const [shift, setShift] = useState<ShiftRecord | null>(null);
  const [loading, setLoading] = useState(false);

  const live = shift && shift.status !== 'not_started' && shift.actual_start
    ? calcLiveWorking(shift)
    : null;

  const openBreak = shift?.breaks.find(b => !b.ended_at);

  const handleStartShift = async () => {
    if (!user) return;
    setLoading(true);
    const s = await startShift(user.id, activeTrip?.id);
    setShift(s);
    setLoading(false);
  };

  const handleEndShift = () => {
    if (!shift) return;
    Alert.alert('End Shift', 'Are you sure you want to clock out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clock Out', style: 'destructive', onPress: async () => {
        setLoading(true);
        const ended = await endShift(shift);
        setShift(ended);
        setLoading(false);
        navigation.navigate('ShiftSummary', { shiftId: ended.id });
      }},
    ]);
  };

  const handleBreak = async (type: 'short_break' | 'lunch') => {
    if (!shift) return;
    setLoading(true);
    const updated = await startBreak(shift, type);
    setShift(updated);
    setLoading(false);
  };

  const handleEndBreak = async () => {
    if (!shift) return;
    setLoading(true);
    const updated = await endBreak(shift);
    setShift(updated);
    setLoading(false);
  };

  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const dateStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const shiftStatus: ShiftStatus = shift?.status ?? 'not_started';
  const statusColor = STATUS_COLOR[shiftStatus];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Shift Clock</Text>
        <TouchableOpacity onPress={() => navigation.navigate('AttendanceHistory')} style={styles.histBtn}>
          <Text style={styles.histText}>History</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Live Clock */}
        <View style={styles.clockCard}>
          <Text style={styles.clockTime}>{timeStr}</Text>
          <Text style={styles.clockDate}>{dateStr}</Text>

          {/* Status pill */}
          <View style={[styles.statusPill, { borderColor: statusColor, backgroundColor: statusColor + '18' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>{STATUS_LABEL[shiftStatus]}</Text>
          </View>

          {/* Scheduled hours */}
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleText}>Scheduled 09:00 AM – 06:00 PM</Text>
          </View>
        </View>

        {/* Live metrics */}
        {live && (
          <View style={styles.metricsGrid}>
            <MetricCard label="Working" value={formatDuration(live.working_minutes)} icon="⏱" color={colors.success} colors={colors} />
            <MetricCard label="Break" value={formatDuration(live.break_minutes)} icon="☕" color={colors.warning} colors={colors} />
            <MetricCard label="Overtime" value={formatDuration(live.overtime_minutes)} icon="🔥" color={live.overtime_minutes > 0 ? colors.error : colors.textMuted} colors={colors} />
            <MetricCard label="Elapsed" value={formatDuration(live.elapsed_minutes)} icon="📅" color={colors.info} colors={colors} />
          </View>
        )}

        {/* Shift start info */}
        {shift?.actual_start && (
          <View style={styles.infoCard}>
            <InfoRow icon="▶" label="Clocked In" value={new Date(shift.actual_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} colors={colors} />
            {shift.late_by_minutes > 0 && (
              <InfoRow icon="⚠" label="Late By" value={formatDuration(shift.late_by_minutes)} valueColor={colors.warning} colors={colors} />
            )}
            {shift.actual_end && (
              <InfoRow icon="⏹" label="Clocked Out" value={new Date(shift.actual_end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} colors={colors} />
            )}
            <InfoRow icon="🏷" label="Attendance" value={shift.attendance_status.replace('_', ' ').toUpperCase()} valueColor={shift.attendance_status === 'late' ? colors.warning : colors.success} colors={colors} />
          </View>
        )}

        {/* Break history */}
        {shift && shift.breaks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>BREAKS TODAY</Text>
            {shift.breaks.map((b, i) => (
              <View key={b.id} style={styles.breakRow}>
                <Text style={styles.breakIcon}>{b.break_type === 'lunch' ? '🍽' : '☕'}</Text>
                <View style={styles.breakInfo}>
                  <Text style={styles.breakType}>{b.break_type === 'lunch' ? 'Lunch Break' : `Short Break ${i + 1}`}</Text>
                  <Text style={styles.breakTime}>
                    {new Date(b.started_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    {b.ended_at ? ` → ${new Date(b.ended_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` : ' → ongoing'}
                  </Text>
                </View>
                {b.duration_minutes != null && (
                  <Text style={styles.breakDur}>{formatDuration(b.duration_minutes)}</Text>
                )}
              </View>
            ))}
          </View>
        )}

      </ScrollView>

      {/* Action buttons */}
      <View style={styles.actions}>
        {shiftStatus === 'not_started' && (
          <TouchableOpacity style={styles.startBtn} onPress={handleStartShift} disabled={loading} activeOpacity={0.85}>
            <Text style={styles.startBtnText}>▶  Clock In</Text>
          </TouchableOpacity>
        )}

        {shiftStatus === 'active' && (
          <View style={styles.activeActions}>
            <TouchableOpacity style={styles.breakBtn} onPress={() => handleBreak('short_break')} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.breakBtnText}>☕  Break</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.lunchBtn} onPress={() => handleBreak('lunch')} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.lunchBtnText}>🍽  Lunch</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.endBtn} onPress={handleEndShift} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.endBtnText}>⏹  End Shift</Text>
            </TouchableOpacity>
          </View>
        )}

        {(shiftStatus === 'on_break' || shiftStatus === 'on_lunch') && (
          <View style={styles.onBreakActions}>
            <View style={[styles.breakActiveBanner, { borderColor: shiftStatus === 'on_lunch' ? colors.info : colors.warning }]}>
              <Text style={styles.breakActiveTxt}>
                {shiftStatus === 'on_lunch' ? '🍽 Lunch in progress' : '☕ Break in progress'}
                {openBreak ? ` — ${formatDuration(Math.round((Date.now() - new Date(openBreak.started_at).getTime()) / 60000))}` : ''}
              </Text>
            </View>
            <TouchableOpacity style={styles.resumeBtn} onPress={handleEndBreak} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.resumeBtnText}>▶  Resume Shift</Text>
            </TouchableOpacity>
          </View>
        )}

        {shiftStatus === 'ended' && (
          <View style={styles.endedBanner}>
            <Text style={styles.endedText}>Shift completed. Good work today! 👏</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function MetricCard({ label, value, icon, color, colors }: { label: string; value: string; icon: string; color: string; colors: ThemeColors }): React.JSX.Element {
  const s = useMemo(() => StyleSheet.create({
    card: { flex: 1, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, padding: 12, alignItems: 'center' as const, gap: 4 },
    icon: { fontSize: 20 },
    value: { fontSize: 16, fontWeight: '800' as const },
    label: { fontSize: 10, fontWeight: '600' as const, color: colors.textMuted, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
  }), [colors]);
  return (
    <View style={[s.card, { borderColor: color + '40' }]}>
      <Text style={s.icon}>{icon}</Text>
      <Text style={[s.value, { color }]}>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value, valueColor, colors }: { icon: string; label: string; value: string; valueColor?: string; colors: ThemeColors }): React.JSX.Element {
  const s = useMemo(() => StyleSheet.create({
    row: { flexDirection: 'row' as const, alignItems: 'center' as const, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 },
    icon: { fontSize: 14, width: 20, textAlign: 'center' as const },
    label: { flex: 1, fontSize: 13, color: colors.textSecondary },
    value: { fontSize: 13, fontWeight: '700' as const, color: colors.textPrimary },
  }), [colors]);
  return (
    <View style={s.row}>
      <Text style={s.icon}>{icon}</Text>
      <Text style={s.label}>{label}</Text>
      <Text style={[s.value, valueColor ? { color: valueColor } : {}]}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: c.textPrimary },
  histBtn: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: c.surfaceElevated, borderRadius: 10 },
  histText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 16 },

  clockCard: { backgroundColor: c.card, borderRadius: 18, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: c.border },
  clockTime: { fontSize: 44, fontWeight: '900', color: c.textPrimary, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  clockDate: { fontSize: 14, color: c.textSecondary },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginTop: 4 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '700' },
  scheduleRow: { marginTop: 4 },
  scheduleText: { fontSize: 12, color: c.textMuted },

  metricsGrid: { flexDirection: 'row', gap: 8 },

  infoCard: { backgroundColor: c.card, borderRadius: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: c.border },

  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  breakRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.border, gap: 10 },
  breakIcon: { fontSize: 20 },
  breakInfo: { flex: 1 },
  breakType: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  breakTime: { fontSize: 11, color: c.textSecondary, marginTop: 2 },
  breakDur: { fontSize: 13, fontWeight: '700', color: c.warning },

  actions: { padding: 16, paddingBottom: 28, borderTopWidth: 1, borderTopColor: c.border, gap: 10 },
  startBtn: { backgroundColor: c.success, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  startBtnText: { fontSize: 17, fontWeight: '800', color: c.white, letterSpacing: 0.5 },
  activeActions: { flexDirection: 'row', gap: 8 },
  breakBtn: { flex: 1, backgroundColor: c.warningLight, borderRadius: 12, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: c.warning },
  breakBtnText: { fontSize: 13, fontWeight: '700', color: c.warning },
  lunchBtn: { flex: 1, backgroundColor: c.infoLight, borderRadius: 12, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: c.info },
  lunchBtnText: { fontSize: 13, fontWeight: '700', color: c.info },
  endBtn: { flex: 1, backgroundColor: c.errorLight, borderRadius: 12, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: c.error },
  endBtnText: { fontSize: 13, fontWeight: '700', color: c.error },
  onBreakActions: { gap: 10 },
  breakActiveBanner: { backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1 },
  breakActiveTxt: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  resumeBtn: { backgroundColor: c.success, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  resumeBtnText: { fontSize: 17, fontWeight: '800', color: c.white },
  endedBanner: { backgroundColor: c.successLight, borderRadius: 14, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: c.success },
  endedText: { fontSize: 15, fontWeight: '600', color: c.success },
});
