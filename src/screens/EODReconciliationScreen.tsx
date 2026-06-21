import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { useOrdersStore } from '../store/ordersStore';
import { useAuthStore } from '../store/authStore';
import { enqueue } from '../services/syncService';
import { getCashForTrip } from '../database/db';
import Button from '../components/Button';
import { Card, SectionHeader } from '../components/Card';
import OfflineBanner from '../components/OfflineBanner';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, CashCollection } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'EODReconciliation'>;

export default function EODReconciliationScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { tripId } = route.params;

  const { user } = useAuthStore();
  const { orders, activeTrip } = useOrdersStore();
  const [cashRecords, setCashRecords] = useState<CashCollection[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const records = getCashForTrip(tripId);
    setCashRecords(records);
  }, [tripId]);

  const delivered = orders.filter(o => o.status === 'delivered').length;
  const exceptions = orders.filter(o => o.status === 'exception').length;
  const attempted = orders.filter(o => o.status === 'attempted').length;
  const totalOrders = orders.length;

  const totalCOD = cashRecords.reduce((sum, c) => sum + c.amount_due, 0);
  const totalCollected = cashRecords.reduce((sum, c) => sum + c.amount_tendered, 0);
  const totalChange = cashRecords.reduce((sum, c) => sum + c.change_returned, 0);
  const netCash = totalCollected - totalChange;

  const handleSubmit = useCallback(async () => {
    if (!activeTrip) { Alert.alert('Error', 'No active trip found'); return; }

    Alert.alert(
      'Submit End of Day',
      `Confirm EOD for ${delivered}/${totalOrders} deliveries. Net cash: ₹${netCash.toFixed(2)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setLoading(true);
            try {
              const eodId = uuid.v4();
              const eod = {
                id: eodId,
                trip_id: tripId,
                driver_id: user?.id ?? '',
                hub_id: user?.hub_id ?? '',
                status: 'submitted' as const,
                total_cod_amount: totalCOD,
                total_collected: netCash,
                cash_variance: 0,
                orders_delivered: delivered,
                orders_attempted: attempted,
                orders_exception: exceptions,
                orders_pending: totalOrders - delivered - exceptions - attempted,
                submitted_at: new Date().toISOString(),
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };

              enqueue({
                local_id: uuid.v4(),
                type: 'eod',
                payload: eod,
                queued_at: new Date().toISOString(),
              });

              setSubmitted(true);
            } catch (error) {
              Alert.alert('Error', 'Failed to submit EOD. It will sync when you reconnect.');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  }, [activeTrip, delivered, totalOrders, netCash, tripId, user, totalCOD, attempted, exceptions]);

  if (submitted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successScreen}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Day Complete!</Text>
          <Text style={styles.successSub}>
            EOD submitted. Your supervisor will verify and reconcile.
          </Text>
          <View style={styles.successStats}>
            <StatRow label="Delivered" value={delivered} color={colors.success} styles={styles} />
            <StatRow label="Exceptions" value={exceptions} color={colors.error} styles={styles} />
            <StatRow label="Net Cash" value={`₹${netCash.toFixed(2)}`} color={colors.primary} styles={styles} />
          </View>
          <Button
            label="Back to Dashboard"
            onPress={() => navigation.navigate('Dashboard')}
            style={styles.doneBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>End of Day</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.date}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>

        {/* Delivery Summary */}
        <SectionHeader title="Delivery Summary" />
        <Card style={styles.summaryCard}>
          <View style={styles.summaryGrid}>
            <SummaryBox label="Total" value={totalOrders} styles={styles} />
            <SummaryBox label="Delivered" value={delivered} color={colors.success} styles={styles} />
            <SummaryBox label="Exceptions" value={exceptions} color={colors.error} styles={styles} />
            <SummaryBox label="Pending" value={totalOrders - delivered - exceptions} color={colors.warning} styles={styles} />
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${totalOrders > 0 ? (delivered / totalOrders) * 100 : 0}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {totalOrders > 0 ? Math.round((delivered / totalOrders) * 100) : 0}% completion rate
          </Text>
        </Card>

        {/* Cash Summary */}
        <SectionHeader title="Cash Summary" />
        <Card style={styles.cashCard}>
          <CashRow label="Total COD Due" value={totalCOD} styles={styles} />
          <CashRow label="Total Collected" value={totalCollected} styles={styles} />
          <CashRow label="Change Given" value={totalChange} styles={styles} />
          <View style={styles.cashDivider} />
          <CashRow label="Net Cash to Deposit" value={netCash} bold highlight styles={styles} />
        </Card>

        {/* Individual collections */}
        {cashRecords.length > 0 && (
          <>
            <SectionHeader title={`Collections (${cashRecords.length})`} />
            {cashRecords.map(c => (
              <Card key={c.id} style={styles.collectionCard}>
                <View style={styles.collectionRow}>
                  <Text style={styles.collectionOrder}>{c.order_id.slice(0, 8)}…</Text>
                  <Text style={styles.collectionAmt}>₹{c.amount_tendered.toFixed(2)}</Text>
                </View>
                <Text style={styles.collectionTime}>{new Date(c.collected_at).toLocaleTimeString('en-IN')}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Submit End of Day"
          onPress={handleSubmit}
          loading={loading}
        />
      </View>
    </SafeAreaView>
  );
}

type Styles = ReturnType<typeof makeStyles>;

function SummaryBox({ label, value, color, styles }: { label: string; value: number; color?: string; styles: Styles }): React.JSX.Element {
  return (
    <View style={styles.summaryBox}>
      <Text style={[styles.summaryVal, color ? { color } : null]}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function CashRow({ label, value, bold, highlight, styles }: { label: string; value: number; bold?: boolean; highlight?: boolean; styles: Styles }): React.JSX.Element {
  return (
    <View style={styles.cashRow}>
      <Text style={[styles.cashLabel, bold && styles.cashBold]}>{label}</Text>
      <Text style={[styles.cashVal, bold && styles.cashBold, highlight && styles.cashHighlight]}>
        ₹{value.toFixed(2)}
      </Text>
    </View>
  );
}

function StatRow({ label, value, color, styles }: { label: string; value: number | string; color: string; styles: Styles }): React.JSX.Element {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statVal, { color }]}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 20, fontWeight: '800', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  date: { fontSize: 14, color: c.textSecondary, paddingTop: 4 },
  summaryCard: { gap: 12 },
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  summaryBox: { alignItems: 'center', gap: 4 },
  summaryVal: { fontSize: 28, fontWeight: '800', color: c.textPrimary },
  summaryLabel: { fontSize: 12, color: c.textSecondary },
  progressBar: { height: 8, backgroundColor: c.surfaceElevated, borderRadius: 4 },
  progressFill: { height: 8, backgroundColor: c.success, borderRadius: 4 },
  progressText: { fontSize: 12, color: c.textSecondary, textAlign: 'center' },
  cashCard: { gap: 8 },
  cashRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  cashLabel: { fontSize: 14, color: c.textSecondary },
  cashVal: { fontSize: 14, color: c.textPrimary },
  cashBold: { fontWeight: '700', color: c.textPrimary },
  cashHighlight: { color: c.primary, fontSize: 16 },
  cashDivider: { height: 1, backgroundColor: c.border, marginVertical: 4 },
  collectionCard: { paddingVertical: 10 },
  collectionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  collectionOrder: { fontSize: 13, color: c.textSecondary, fontFamily: 'monospace' },
  collectionAmt: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  collectionTime: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
  successScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' },
  successIconText: { fontSize: 48, color: c.white, fontWeight: '800' },
  successTitle: { fontSize: 28, fontWeight: '800', color: c.textPrimary },
  successSub: { fontSize: 15, color: c.textSecondary, textAlign: 'center', lineHeight: 22 },
  successStats: { width: '100%', backgroundColor: c.card, borderRadius: 12, padding: 16, gap: 8, borderWidth: 1, borderColor: c.border },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statLabel: { fontSize: 14, color: c.textSecondary },
  statVal: { fontSize: 16, fontWeight: '700' },
  doneBtn: { alignSelf: 'stretch', marginTop: 8 },
});
