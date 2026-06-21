import React, { useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAuthStore } from '../store/authStore';
import { useOrdersStore } from '../store/ordersStore';
import { useSyncStore } from '../store/syncStore';
import { useDemoStore } from '../store/demoStore';
import OfflineBanner from '../components/OfflineBanner';
import { Card, StatusBadge, SectionHeader } from '../components/Card';
import SOSButton from '../components/SOSButton';
import DemoBanner from '../components/DemoBanner';
import DemoActivityFeed from '../components/DemoActivityFeed';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function DashboardScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { orders, activeTrip, isLoading, fetchFromAPI } = useOrdersStore();
  const { isOnline, pendingCount } = useSyncStore();
  const isDemoMode = useDemoStore((s) => s.isDemoMode);

  useEffect(() => { if (!isDemoMode) fetchFromAPI(); }, [isDemoMode]);

  const handleRefresh = useCallback(() => { if (!isDemoMode) fetchFromAPI(); }, [isDemoMode]);

  const delivered = orders.filter(o => o.status === 'delivered').length;
  const pending = orders.filter(o => o.status === 'out_for_delivery').length;
  const exceptions = orders.filter(o => o.status === 'exception').length;
  const codTotal = orders.filter(o => o.payment_type === 'cod' && o.status === 'delivered')
    .reduce((sum, o) => sum + o.cod_amount, 0);

  const todayGreeting = (): string => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Demo banner */}
        {isDemoMode && <DemoBanner />}

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{todayGreeting()},</Text>
            <Text style={styles.userName}>{user?.first_name ?? 'Driver'}</Text>
          </View>
          <View style={styles.statusDot}>
            <View style={[styles.dot, { backgroundColor: isOnline ? colors.success : colors.offline }]} />
            <Text style={styles.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
          </View>
        </View>

        {/* Today's Stats */}
        <SectionHeader title="Today's Summary" />
        <View style={styles.statsGrid}>
          <StatCard label="Total Orders" value={orders.length} color={colors.textPrimary} colors={colors} styles={styles} />
          <StatCard label="Delivered" value={delivered} color={colors.success} colors={colors} styles={styles} />
          <StatCard label="Pending" value={pending} color={colors.info} colors={colors} styles={styles} />
          <StatCard label="Exceptions" value={exceptions} color={colors.error} colors={colors} styles={styles} />
        </View>

        {/* COD Card */}
        {codTotal > 0 && (
          <Card style={styles.codCard}>
            <Text style={styles.codLabel}>Cash Collected Today</Text>
            <Text style={styles.codAmount}>₹{codTotal.toFixed(2)}</Text>
          </Card>
        )}

        {/* Active Trip */}
        {activeTrip && (
          <>
            <SectionHeader
              title="Active Trip"
              action={{ label: 'View Route', onPress: () => navigation.navigate('TodaysRoute') }}
            />
            <Card onPress={() => navigation.navigate('TodaysRoute')}>
              <View style={styles.tripRow}>
                <View>
                  <Text style={styles.tripId}>{activeTrip.route?.name ?? 'Route'}</Text>
                  <Text style={styles.tripMeta}>
                    {activeTrip.stops_completed}/{activeTrip.stops_total} stops · {activeTrip.vehicle?.license_plate ?? ''}
                  </Text>
                </View>
                <StatusBadge status={activeTrip.status} />
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${activeTrip.stops_total > 0 ? (activeTrip.stops_completed / activeTrip.stops_total) * 100 : 0}%` }]} />
              </View>
            </Card>
          </>
        )}

        {/* Quick Actions */}
        <SectionHeader title="Quick Actions" />
        <View style={styles.actionsGrid}>
          <QuickAction label="Today's Route" icon="⇢" onPress={() => navigation.navigate('TodaysRoute')} styles={styles} />
          <QuickAction label="All Orders" icon="☰" onPress={() => navigation.navigate('AssignedOrders')} styles={styles} />
          <QuickAction label="Shift Clock" icon="⏱" onPress={() => navigation.navigate('ShiftClock')} styles={styles} />
          <QuickAction label="Attendance" icon="📅" onPress={() => navigation.navigate('AttendanceHistory')} styles={styles} />
          <QuickAction label="Returns" icon="↩" onPress={() => navigation.navigate('ReturnsList')} styles={styles} />
          <QuickAction label="My Stats" icon="📊" onPress={() => navigation.navigate('RiderDashboard')} styles={styles} />
          {activeTrip && (
            <QuickAction label="End of Day" icon="✓" onPress={() => navigation.navigate('EODReconciliation', { tripId: activeTrip.id })} styles={styles} />
          )}
          {pendingCount > 0 && (
            <QuickAction label={`Sync (${pendingCount})`} icon="↑" onPress={() => {}} highlight styles={styles} />
          )}
        </View>
        {/* Demo activity feed + metrics */}
        {isDemoMode && (
          <>
            <SectionHeader title="Live Activity" />
            <DemoActivityFeed />
          </>
        )}
      </ScrollView>
      <SOSButton />
    </SafeAreaView>
  );
}

function StatCard({ label, value, color, colors, styles }: { label: string; value: number; color: string; colors: ThemeColors; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({ label, icon, onPress, highlight, styles }: { label: string; icon: string; onPress: () => void; highlight?: boolean; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <TouchableOpacity
      style={[styles.quickAction, highlight && styles.quickActionHighlight]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.quickIcon}>{icon}</Text>
      <Text style={styles.quickLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 16, paddingBottom: 8 },
  greeting: { fontSize: 14, color: c.textSecondary },
  userName: { fontSize: 24, fontWeight: '800', color: c.textPrimary },
  statusDot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, color: c.textSecondary },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  statCard: {
    flex: 1, minWidth: '45%',
    backgroundColor: c.card, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    padding: 16, alignItems: 'center', gap: 4,
  },
  statValue: { fontSize: 32, fontWeight: '800' },
  statLabel: { fontSize: 12, color: c.textSecondary, textAlign: 'center' },
  codCard: { alignItems: 'flex-start', gap: 4 },
  codLabel: { fontSize: 13, color: c.textSecondary },
  codAmount: { fontSize: 28, fontWeight: '800', color: c.primary },
  tripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  tripId: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
  tripMeta: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
  progressBar: { height: 6, backgroundColor: c.surfaceElevated, borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: c.primary, borderRadius: 3 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickAction: {
    flex: 1, minWidth: '45%',
    backgroundColor: c.card, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    padding: 16, alignItems: 'center', gap: 8,
  },
  quickActionHighlight: { borderColor: c.primary, backgroundColor: 'rgba(245,166,35,0.08)' },
  quickIcon: { fontSize: 24 },
  quickLabel: { fontSize: 13, fontWeight: '600', color: c.textPrimary, textAlign: 'center' },
});
