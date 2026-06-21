import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getAssignedReturns, RETURN_REASON_LABELS } from '../services/returnsService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ReturnRequest, ReturnStatus } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const STATUS_LABEL: Record<ReturnStatus, string> = {
  requested:        'Requested',
  approved:         'Approved',
  rejected_request: 'Rejected',
  pickup_scheduled: 'Pickup Scheduled',
  pickup_failed:    'Pickup Failed',
  picked_up:        'Picked Up',
  in_transit:       'In Transit',
  hub_received:     'At Hub',
  verified:         'Verified',
  completed:        'Completed',
};

const TYPE_ICON: Record<string, string> = { return: '↩', exchange: '↔' };

export default function ReturnsListScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'active' | 'completed' | 'all'>('active');

  const STATUS_COLOR: Record<ReturnStatus, string> = {
    requested:        colors.textMuted,
    approved:         colors.info,
    rejected_request: colors.error,
    pickup_scheduled: colors.warning,
    pickup_failed:    colors.error,
    picked_up:        colors.primary,
    in_transit:       colors.primary,
    hub_received:     colors.info,
    verified:         colors.success,
    completed:        colors.success,
  };

  const load = useCallback(async (isRefresh = false) => {
    if (!user) return;
    if (isRefresh) setRefreshing(true);
    const data = await getAssignedReturns(user.id);
    setReturns(data);
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const filtered = returns.filter(r => {
    if (filter === 'active')    return !['completed', 'rejected_request'].includes(r.status);
    if (filter === 'completed') return ['completed', 'rejected_request'].includes(r.status);
    return true;
  });

  const activeCount    = returns.filter(r => !['completed', 'rejected_request'].includes(r.status)).length;
  const pickupDueCount = returns.filter(r => r.status === 'pickup_scheduled').length;

  const renderItem = ({ item }: { item: ReturnRequest }) => {
    const sc = STATUS_COLOR[item.status];
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ReturnDetail', { returnId: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardTop}>
          <View style={styles.cardLeft}>
            <Text style={styles.typeIcon}>{TYPE_ICON[item.return_type]}</Text>
            <View>
              <Text style={styles.trackingNum}>{item.original_tracking_number}</Text>
              <Text style={styles.customerName}>{item.customer_name}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: sc + '20', borderColor: sc }]}>
            <Text style={[styles.statusText, { color: sc }]}>{STATUS_LABEL[item.status]}</Text>
          </View>
        </View>

        <View style={styles.cardMeta}>
          <Text style={styles.metaText}>📋 {RETURN_REASON_LABELS[item.reason]}</Text>
          <Text style={styles.metaText}>📦 {item.items.length} item{item.items.length !== 1 ? 's' : ''}</Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.footerText}>📍 {item.customer_address}</Text>
          <Text style={styles.footerDate}>
            {new Date(item.requested_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </Text>
        </View>

        {item.status === 'pickup_scheduled' && (
          <TouchableOpacity
            style={styles.pickupCta}
            onPress={() => navigation.navigate('ReturnPickup', { returnId: item.id })}
            activeOpacity={0.85}
          >
            <Text style={styles.pickupCtaText}>Start Pickup →</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Returns</Text>
          {activeCount > 0 && (
            <View style={styles.countBadge}><Text style={styles.countText}>{activeCount}</Text></View>
          )}
        </View>
      </View>

      {/* Summary chips */}
      {pickupDueCount > 0 && (
        <View style={styles.alertBanner}>
          <Text style={styles.alertText}>🚚 {pickupDueCount} pickup{pickupDueCount > 1 ? 's' : ''} scheduled today</Text>
        </View>
      )}

      {/* Filter tabs */}
      <View style={styles.tabs}>
        {(['active', 'completed', 'all'] as const).map(f => (
          <TouchableOpacity key={f} style={[styles.tab, filter === f && styles.tabActive]} onPress={() => setFilter(f)}>
            <Text style={[styles.tabText, filter === f && styles.tabTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No {filter === 'all' ? '' : filter} returns</Text>
              <Text style={styles.emptySub}>Return tasks assigned to you will appear here.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  headerText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  countBadge: { backgroundColor: c.primary, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { fontSize: 12, fontWeight: '800', color: c.textInverse },
  alertBanner: { backgroundColor: c.warningLight, borderBottomWidth: 1, borderBottomColor: c.warning, paddingHorizontal: 16, paddingVertical: 10 },
  alertText: { fontSize: 13, fontWeight: '600', color: c.warning },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: c.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: c.textMuted },
  tabTextActive: { color: c.primary },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  typeIcon: { fontSize: 24, width: 32, textAlign: 'center' },
  trackingNum: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  customerName: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
  statusBadge: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardMeta: { flexDirection: 'row', gap: 16 },
  metaText: { fontSize: 12, color: c.textSecondary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { fontSize: 12, color: c.textMuted, flex: 1 },
  footerDate: { fontSize: 11, color: c.textMuted },
  pickupCta: { backgroundColor: c.primary, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  pickupCtaText: { fontSize: 14, fontWeight: '800', color: c.textInverse },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
  emptySub: { fontSize: 13, color: c.textSecondary, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18 },
});
