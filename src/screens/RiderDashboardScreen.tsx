import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getRiderStats } from '../services/riderIntelligenceService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, RiderStats } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function RiderDashboardScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [stats, setStats] = useState<RiderStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const s = await getRiderStats(user.id);
    setStats(s);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const scoreColor = (s: number) => s >= 85 ? colors.success : s >= 70 ? colors.warning : colors.error;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Rider Intelligence</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {!stats ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />
        ) : (
          <>
            {/* Performance Score */}
            <View style={styles.scoreCard}>
              <View style={styles.scoreLeft}>
                <Text style={styles.scoreLabel}>Performance Score</Text>
                <Text style={[styles.scoreValue, { color: scoreColor(stats.performance_score) }]}>{stats.performance_score}</Text>
                <Text style={styles.scoreSubtitle}>out of 100</Text>
              </View>
              <View style={styles.scoreRight}>
                <View style={styles.rankBadge}>
                  <Text style={styles.rankIcon}>🏅</Text>
                  <Text style={styles.rankText}>Rank #{stats.rank_in_hub}</Text>
                  <Text style={styles.rankSub}>of {stats.total_riders_in_hub} riders</Text>
                </View>
                <View style={styles.streakBadge}>
                  <Text style={styles.streakIcon}>🔥</Text>
                  <Text style={styles.streakText}>{stats.current_streak_days} day streak</Text>
                </View>
              </View>
            </View>

            {/* Today's Activity */}
            <View style={styles.sectionLabel}>
              <Text style={styles.sectionText}>TODAY</Text>
            </View>
            <View style={styles.todayGrid}>
              <TodayCard icon="📦" label="Deliveries"   value={stats.today_deliveries} color={colors.info} styles={styles} />
              <TodayCard icon="↩"  label="Returns"      value={stats.today_returns}    color={colors.warning} styles={styles} />
              <TodayCard icon="₹"  label="Earnings"     value={`₹${stats.today_earnings}`} color={colors.success} isText styles={styles} />
            </View>

            {/* Rates */}
            <View style={styles.ratesCard}>
              <RateBar label="On-Time Rate"      value={stats.on_time_rate}         color={colors.success} styles={styles} />
              <View style={styles.rateDivider} />
              <RateBar label="Delivery Success"  value={stats.delivery_success_rate} color={colors.info} styles={styles} />
            </View>

            {/* Weekly / Monthly summary */}
            <View style={styles.sectionLabel}>
              <Text style={styles.sectionText}>THIS WEEK</Text>
            </View>
            <View style={styles.summaryRow}>
              <SummaryCard label="Deliveries" value={stats.week_deliveries} styles={styles} />
              <SummaryCard label="Earnings"   value={`₹${stats.week_earnings.toLocaleString()}`} isText styles={styles} />
            </View>

            <View style={styles.sectionLabel}>
              <Text style={styles.sectionText}>THIS MONTH</Text>
            </View>
            <View style={styles.summaryRow}>
              <SummaryCard label="Deliveries" value={stats.month_deliveries} styles={styles} />
              <SummaryCard label="Earnings"   value={`₹${stats.month_earnings.toLocaleString()}`} isText styles={styles} />
            </View>

            {/* Navigation tiles */}
            <View style={styles.sectionLabel}>
              <Text style={styles.sectionText}>QUICK ACCESS</Text>
            </View>
            <View style={styles.tilesGrid}>
              <NavTile icon="💰" label="Earnings"     onPress={() => navigation.navigate('Earnings')} styles={styles} />
              <NavTile icon="🎯" label="Incentives"   onPress={() => navigation.navigate('Incentives')} styles={styles} />
              <NavTile icon="⭐" label="Ratings"      onPress={() => navigation.navigate('Ratings')} styles={styles} />
              <NavTile icon="📚" label="Training"     onPress={() => navigation.navigate('TrainingDocuments')} styles={styles} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function TodayCard({ icon, label, value, color, isText, styles }: { icon: string; label: string; value: number | string; color: string; isText?: boolean; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={[styles.todayCard, { borderTopColor: color }]}>
      <Text style={styles.todayIcon}>{icon}</Text>
      <Text style={[styles.todayValue, isText ? { fontSize: 20 } : {}, { color }]}>{value}</Text>
      <Text style={styles.todayLabel}>{label}</Text>
    </View>
  );
}

function RateBar({ label, value, color, styles }: { label: string; value: number; color: string; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.rateRow}>
      <Text style={styles.rateLabel}>{label}</Text>
      <View style={styles.rateBarTrack}>
        <View style={[styles.rateBarFill, { width: `${value}%` as unknown as number, backgroundColor: color }]} />
      </View>
      <Text style={[styles.ratePct, { color }]}>{value.toFixed(1)}%</Text>
    </View>
  );
}

function SummaryCard({ label, value, isText, styles }: { label: string; value: number | string; isText?: boolean; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function NavTile({ icon, label, onPress, styles }: { icon: string; label: string; onPress: () => void; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <TouchableOpacity style={styles.navTile} onPress={onPress} activeOpacity={0.75}>
      <Text style={styles.navIcon}>{icon}</Text>
      <Text style={styles.navLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  scoreCard: { backgroundColor: c.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', gap: 16 },
  scoreLeft: { flex: 1 },
  scoreLabel: { fontSize: 12, color: c.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  scoreValue: { fontSize: 56, fontWeight: '900', lineHeight: 64 },
  scoreSubtitle: { fontSize: 12, color: c.textMuted },
  scoreRight: { alignItems: 'center', gap: 10 },
  rankBadge: { backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 10, alignItems: 'center', gap: 2 },
  rankIcon: { fontSize: 22 },
  rankText: { fontSize: 13, fontWeight: '700', color: c.primary },
  rankSub: { fontSize: 10, color: c.textMuted },
  streakBadge: { backgroundColor: '#FF6B2B15', borderRadius: 12, padding: 10, alignItems: 'center', flexDirection: 'row', gap: 6 },
  streakIcon: { fontSize: 18 },
  streakText: { fontSize: 13, fontWeight: '700', color: '#FF6B2B' },
  sectionLabel: { marginTop: 4 },
  sectionText: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  todayGrid: { flexDirection: 'row', gap: 8 },
  todayCard: { flex: 1, backgroundColor: c.card, borderRadius: 14, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.border, borderTopWidth: 3 },
  todayIcon: { fontSize: 22 },
  todayValue: { fontSize: 26, fontWeight: '800' },
  todayLabel: { fontSize: 11, color: c.textSecondary, fontWeight: '600' },
  ratesCard: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border, gap: 12 },
  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rateLabel: { fontSize: 12, color: c.textSecondary, width: 120 },
  rateBarTrack: { flex: 1, height: 8, backgroundColor: c.surfaceElevated, borderRadius: 4, overflow: 'hidden' },
  rateBarFill: { height: 8, borderRadius: 4 },
  ratePct: { fontSize: 13, fontWeight: '700', width: 50, textAlign: 'right' },
  rateDivider: { height: 1, backgroundColor: c.border },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: { flex: 1, backgroundColor: c.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
  summaryValue: { fontSize: 22, fontWeight: '800', color: c.textPrimary },
  summaryLabel: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  navTile: { width: '47%', backgroundColor: c.card, borderRadius: 14, padding: 18, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.border },
  navIcon: { fontSize: 28 },
  navLabel: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
});
