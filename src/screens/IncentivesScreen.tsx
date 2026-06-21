import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import {
  getIncentiveRules, getIncentiveEvents, getPenalties, getRiderStats,
} from '../services/riderIntelligenceService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { IncentiveRule, IncentiveEvent, PenaltyEvent, RiderStats } from '../types';

type Tab = 'events' | 'rules' | 'penalties';

const RULE_TYPE_ICONS: Record<string, string> = {
  on_time_bonus: '⚡',
  return_pickup_bonus: '↩',
  streak_reward: '🔥',
  perfect_day: '✅',
  top_performer: '🏆',
};

const PENALTY_TYPE_LABELS: Record<string, string> = {
  missed_pickup: 'Missed Pickup',
  late_delivery: 'Late Delivery',
  pod_missing: 'POD Missing',
  customer_complaint: 'Customer Complaint',
};

export default function IncentivesScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [rules, setRules] = useState<IncentiveRule[]>([]);
  const [events, setEvents] = useState<IncentiveEvent[]>([]);
  const [penalties, setPenalties] = useState<PenaltyEvent[]>([]);
  const [stats, setStats] = useState<RiderStats | null>(null);
  const [tab, setTab] = useState<Tab>('events');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getIncentiveRules(),
      getIncentiveEvents(user.id),
      getPenalties(user.id),
      getRiderStats(user.id),
    ]).then(([r, e, p, s]) => {
      setRules(r);
      setEvents(e);
      setPenalties(p);
      setStats(s);
      setLoading(false);
    });
  }, [user]);

  const totalIncentives = events.reduce((s, e) => s + e.amount, 0);
  const totalPenalties  = penalties.reduce((s, p) => s + p.amount, 0);

  const formatDate = (iso: string) => new Date(iso).toLocaleString('default', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Incentives Engine</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Summary */}
        {stats && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryIcon}>🎯</Text>
              <Text style={[styles.summaryVal, { color: colors.success }]}>+₹{totalIncentives}</Text>
              <Text style={styles.summaryLbl}>Incentives Earned</Text>
            </View>
            <View style={styles.summaryDiv} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryIcon}>🔥</Text>
              <Text style={[styles.summaryVal, { color: '#FF6B2B' }]}>{stats.current_streak_days} days</Text>
              <Text style={styles.summaryLbl}>Active Streak</Text>
            </View>
            <View style={styles.summaryDiv} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryIcon}>⚠</Text>
              <Text style={[styles.summaryVal, { color: colors.error }]}>-₹{totalPenalties}</Text>
              <Text style={styles.summaryLbl}>Penalties</Text>
            </View>
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['events', 'rules', 'penalties'] as Tab[]).map(t => (
            <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'events' ? 'Earned' : t === 'rules' ? 'Rules' : 'Penalties'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
        ) : (
          <View style={styles.content}>

            {tab === 'events' && (
              events.length === 0
                ? <EmptyState message="No incentives earned yet." styles={styles} />
                : events.map(ev => (
                  <View key={ev.id} style={styles.eventCard}>
                    <View style={styles.eventLeft}>
                      <View style={styles.eventIconBg}>
                        <Text style={styles.eventIcon}>{RULE_TYPE_ICONS[ev.rule_id] ?? '🎯'}</Text>
                      </View>
                      <View>
                        <Text style={styles.eventName}>{ev.rule_name}</Text>
                        {ev.context && <Text style={styles.eventContext}>{ev.context}</Text>}
                        <Text style={styles.eventDate}>{formatDate(ev.triggered_at)}</Text>
                      </View>
                    </View>
                    <Text style={styles.eventAmount}>+₹{ev.amount}</Text>
                  </View>
                ))
            )}

            {tab === 'rules' && (
              <>
                <Text style={styles.rulesNote}>Rules apply automatically. Eligible amounts are added to your ledger in real-time.</Text>
                {rules.map(r => (
                  <View key={r.id} style={[styles.ruleCard, !r.is_active && { opacity: 0.45 }]}>
                    <View style={styles.ruleHeader}>
                      <Text style={styles.ruleIcon}>{RULE_TYPE_ICONS[r.type] ?? '🎯'}</Text>
                      <View style={styles.ruleMeta}>
                        <Text style={styles.ruleName}>{r.name}</Text>
                        <Text style={styles.ruleDesc}>{r.description}</Text>
                      </View>
                      <View style={[styles.ruleBadge, { backgroundColor: r.is_active ? colors.success + '22' : colors.textMuted + '22' }]}>
                        <Text style={[styles.ruleBadgeText, { color: r.is_active ? colors.success : colors.textMuted }]}>
                          {r.is_active ? 'ACTIVE' : 'OFF'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.ruleAmount}>
                      <Text style={styles.ruleAmountText}>₹{r.amount} per trigger</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {tab === 'penalties' && (
              penalties.length === 0
                ? <EmptyState message="No penalties — keep it up!" styles={styles} />
                : penalties.map(p => (
                  <View key={p.id} style={styles.penaltyCard}>
                    <View style={styles.penaltyLeft}>
                      <Text style={styles.penaltyType}>{PENALTY_TYPE_LABELS[p.type] ?? p.type}</Text>
                      <Text style={styles.penaltyReason}>{p.reason}</Text>
                      <Text style={styles.penaltyDate}>{formatDate(p.applied_at)}</Text>
                    </View>
                    <View style={styles.penaltyRight}>
                      <Text style={styles.penaltyAmount}>-₹{p.amount}</Text>
                      {p.disputed && <Text style={styles.penaltyDisputed}>DISPUTED</Text>}
                    </View>
                  </View>
                ))
            )}
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function EmptyState({ message, styles }: { message: string; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return <View style={styles.empty}><Text style={styles.emptyText}>{message}</Text></View>;
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  summaryCard: { margin: 16, backgroundColor: c.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center', gap: 2 },
  summaryIcon: { fontSize: 22 },
  summaryVal: { fontSize: 18, fontWeight: '800' },
  summaryLbl: { fontSize: 10, color: c.textMuted, textAlign: 'center' },
  summaryDiv: { width: 1, height: 44, backgroundColor: c.border },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: c.card, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  tabText: { fontSize: 13, fontWeight: '600', color: c.textMuted },
  tabTextActive: { color: c.textPrimary },
  content: { paddingHorizontal: 16, gap: 10 },
  eventCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eventLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 },
  eventIconBg: { width: 40, height: 40, borderRadius: 10, backgroundColor: c.success + '20', alignItems: 'center', justifyContent: 'center' },
  eventIcon: { fontSize: 20 },
  eventName: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
  eventContext: { fontSize: 11, color: c.textSecondary, marginTop: 1 },
  eventDate: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  eventAmount: { fontSize: 16, fontWeight: '800', color: c.success },
  rulesNote: { fontSize: 12, color: c.textMuted, backgroundColor: c.card, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: c.border, marginBottom: 4 },
  ruleCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 8 },
  ruleHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ruleIcon: { fontSize: 24, width: 32 },
  ruleMeta: { flex: 1 },
  ruleName: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  ruleDesc: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  ruleBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  ruleBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  ruleAmount: { backgroundColor: c.surfaceElevated, borderRadius: 8, padding: 8, alignItems: 'center' },
  ruleAmountText: { fontSize: 14, fontWeight: '700', color: c.primary },
  penaltyCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.error + '40', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  penaltyLeft: { flex: 1, gap: 2 },
  penaltyType: { fontSize: 13, fontWeight: '700', color: c.error },
  penaltyReason: { fontSize: 12, color: c.textSecondary },
  penaltyDate: { fontSize: 11, color: c.textMuted },
  penaltyRight: { alignItems: 'flex-end', gap: 4 },
  penaltyAmount: { fontSize: 16, fontWeight: '800', color: c.error },
  penaltyDisputed: { fontSize: 9, fontWeight: '700', color: c.warning, backgroundColor: c.warning + '20', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 14, color: c.textMuted },
});
