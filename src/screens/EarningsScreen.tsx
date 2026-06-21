import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import {
  getEarningsLedger, getPayoutSummary, CATEGORY_LABELS,
} from '../services/riderIntelligenceService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { EarningEntry, PayoutSummary, EarningCategory } from '../types';

type FilterDay = 7 | 30 | 90;

const CATEGORY_ICONS: Record<EarningCategory, string> = {
  delivery: '📦', return_pickup: '↩', incentive: '🎯', bonus: '🎁', penalty: '⚠', adjustment: '✏',
};

export default function EarningsScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [entries, setEntries] = useState<EarningEntry[]>([]);
  const [payout, setPayout] = useState<PayoutSummary | null>(null);
  const [filter, setFilter] = useState<FilterDay>(7);
  const [loading, setLoading] = useState(true);

  const CATEGORY_COLORS: Record<EarningCategory, string> = {
    delivery:      colors.info,
    return_pickup: colors.warning,
    incentive:     colors.success,
    bonus:         '#7C3AED',
    penalty:       colors.error,
    adjustment:    colors.textMuted,
  };

  const PAYOUT_STATUS_COLOR: Record<string, string> = {
    pending: colors.warning, processing: colors.info, paid: colors.success, on_hold: colors.error,
  };

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([getEarningsLedger(user.id, filter), getPayoutSummary(user.id)]).then(([e, p]) => {
      setEntries(e);
      setPayout(p);
      setLoading(false);
    });
  }, [user, filter]);

  const positiveTotal = entries.filter(e => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const penaltyTotal  = entries.filter(e => e.amount < 0).reduce((s, e) => s + e.amount, 0);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })} · ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const renderEntry = ({ item }: { item: EarningEntry }) => (
    <View style={styles.entryRow}>
      <View style={[styles.entryCategoryDot, { backgroundColor: CATEGORY_COLORS[item.category] }]}>
        <Text style={styles.entryIcon}>{CATEGORY_ICONS[item.category]}</Text>
      </View>
      <View style={styles.entryInfo}>
        <Text style={styles.entryDesc} numberOfLines={1}>{item.description}</Text>
        <Text style={styles.entryMeta}>{CATEGORY_LABELS[item.category]} · {formatDate(item.created_at)}</Text>
      </View>
      <Text style={[styles.entryAmount, { color: item.amount >= 0 ? colors.success : colors.error }]}>
        {item.amount >= 0 ? '+' : ''}₹{Math.abs(item.amount)}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Earnings</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Payout card */}
        {payout && (
          <View style={styles.payoutCard}>
            <View style={styles.payoutHeader}>
              <Text style={styles.payoutCycle}>{payout.cycle.toUpperCase()} PAYOUT</Text>
              <View style={[styles.payoutStatusBadge, { backgroundColor: PAYOUT_STATUS_COLOR[payout.status] + '22' }]}>
                <Text style={[styles.payoutStatus, { color: PAYOUT_STATUS_COLOR[payout.status] }]}>{payout.status.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={styles.payoutAmount}>₹{payout.net_payout.toLocaleString()}</Text>
            <Text style={styles.payoutPeriod}>
              {new Date(payout.period_start).toLocaleDateString()} – {new Date(payout.period_end).toLocaleDateString()}
            </Text>
            <View style={styles.payoutBreakdown}>
              <BreakdownItem label="Deliveries" value={payout.total_deliveries} suffix=" trips" styles={styles} colors={colors} />
              <BreakdownItem label="Returns" value={payout.total_returns} suffix=" trips" styles={styles} colors={colors} />
              <BreakdownItem label="Incentives" value={`₹${payout.total_incentives}`} styles={styles} colors={colors} />
              <BreakdownItem label="Penalties" value={`-₹${payout.total_penalties}`} penalty styles={styles} colors={colors} />
            </View>
          </View>
        )}

        {/* Summary bar */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: colors.success }]}>₹{positiveTotal}</Text>
            <Text style={styles.summaryLbl}>Earned</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: colors.error }]}>-₹{Math.abs(penaltyTotal)}</Text>
            <Text style={styles.summaryLbl}>Penalties</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: colors.primary }]}>₹{positiveTotal + penaltyTotal}</Text>
            <Text style={styles.summaryLbl}>Net</Text>
          </View>
        </View>

        {/* Filter */}
        <View style={styles.filterRow}>
          {([7, 30, 90] as FilterDay[]).map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.filterBtn, filter === d && styles.filterBtnActive]}
              onPress={() => setFilter(d)}
            >
              <Text style={[styles.filterText, filter === d && styles.filterTextActive]}>{d} days</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Ledger */}
        <View style={styles.ledgerHeader}>
          <Text style={styles.ledgerTitle}>TRANSACTION LEDGER</Text>
          <Text style={styles.ledgerCount}>{entries.length} entries</Text>
        </View>

        {loading
          ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          : <FlatList
              data={entries}
              keyExtractor={i => i.id}
              renderItem={renderEntry}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.entrySep} />}
            />
        }
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function BreakdownItem({ label, value, suffix, penalty, styles, colors }: { label: string; value: string | number; suffix?: string; penalty?: boolean; styles: ReturnType<typeof makeStyles>; colors: ThemeColors }): React.JSX.Element {
  return (
    <View style={styles.breakdownItem}>
      <Text style={styles.breakdownLabel}>{label}</Text>
      <Text style={[styles.breakdownValue, penalty && { color: colors.error }]}>{value}{suffix ?? ''}</Text>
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
  payoutCard: { margin: 16, backgroundColor: c.card, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: c.border, gap: 4 },
  payoutHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  payoutCycle: { fontSize: 11, fontWeight: '700', color: c.textMuted, letterSpacing: 1 },
  payoutStatusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  payoutStatus: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  payoutAmount: { fontSize: 44, fontWeight: '900', color: c.textPrimary },
  payoutPeriod: { fontSize: 12, color: c.textSecondary, marginBottom: 12 },
  payoutBreakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: 0, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 },
  breakdownItem: { width: '50%', paddingVertical: 4 },
  breakdownLabel: { fontSize: 11, color: c.textMuted },
  breakdownValue: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  summaryBar: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, marginBottom: 12 },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 18, fontWeight: '800' },
  summaryLbl: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  summaryDivider: { width: 1, backgroundColor: c.border },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  filterBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
  filterBtnActive: { backgroundColor: c.primary, borderColor: c.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  filterTextActive: { color: c.textInverse },
  ledgerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 8 },
  ledgerTitle: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2 },
  ledgerCount: { fontSize: 12, color: c.textMuted },
  entryRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  entryCategoryDot: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryIcon: { fontSize: 18 },
  entryInfo: { flex: 1 },
  entryDesc: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  entryMeta: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  entryAmount: { fontSize: 15, fontWeight: '800' },
  entrySep: { height: 1, backgroundColor: c.border, marginLeft: 70 },
});
