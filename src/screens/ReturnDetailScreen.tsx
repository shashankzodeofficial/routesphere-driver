import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { getReturnById, RETURN_REASON_LABELS } from '../services/returnsService';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ReturnRequest, ReturnStatus } from '../types';

type Nav   = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ReturnDetail'>;

const LIFECYCLE: { status: ReturnStatus; label: string; icon: string }[] = [
  { status: 'requested',        label: 'Requested',        icon: '📝' },
  { status: 'approved',         label: 'Approved',         icon: '✅' },
  { status: 'pickup_scheduled', label: 'Pickup Scheduled', icon: '📅' },
  { status: 'picked_up',        label: 'Picked Up',        icon: '📦' },
  { status: 'in_transit',       label: 'In Transit',       icon: '🚚' },
  { status: 'hub_received',     label: 'At Hub',           icon: '🏭' },
  { status: 'verified',         label: 'Verified',         icon: '🔍' },
  { status: 'completed',        label: 'Completed',        icon: '🎉' },
];

const ORDER: Record<ReturnStatus, number> = {
  requested: 0, approved: 1, rejected_request: 1,
  pickup_scheduled: 2, pickup_failed: 2,
  picked_up: 3, in_transit: 4, hub_received: 5, verified: 6, completed: 7,
};

export default function ReturnDetailScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { returnId } = route.params;

  const [ret, setRet] = useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getReturnById(returnId).then(r => { setRet(r); setLoading(false); });
  }, [returnId]);

  if (loading) return (
    <SafeAreaView style={styles.safe}>
      <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />
    </SafeAreaView>
  );

  if (!ret) return (
    <SafeAreaView style={styles.safe}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Return not found.</Text>
      </View>
    </SafeAreaView>
  );

  const currentStep = ORDER[ret.status] ?? 0;
  const isRejected = ret.status === 'rejected_request';
  const isPickupFailed = ret.status === 'pickup_failed';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>{ret.return_type === 'exchange' ? 'Exchange' : 'Return'} Request</Text>
          <Text style={styles.subtitle}>{ret.original_tracking_number}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Lifecycle stepper */}
        <View style={styles.stepperCard}>
          {isRejected ? (
            <View style={styles.rejectedBanner}>
              <Text style={styles.rejectedIcon}>✕</Text>
              <Text style={styles.rejectedText}>Return request was rejected.</Text>
            </View>
          ) : isPickupFailed ? (
            <View style={styles.failedBanner}>
              <Text style={styles.failedIcon}>⚠️</Text>
              <View>
                <Text style={styles.failedTitle}>Pickup Failed</Text>
                <Text style={styles.failedReason}>{ret.pickup_failure_notes ?? ret.pickup_failure_reason}</Text>
              </View>
            </View>
          ) : (
            LIFECYCLE.map((step, idx) => {
              const done    = idx < currentStep;
              const current = idx === currentStep;
              return (
                <View key={step.status} style={styles.stepRow}>
                  <View style={[styles.stepDot,
                    done    && styles.stepDotDone,
                    current && styles.stepDotCurrent,
                  ]}>
                    <Text style={styles.stepDotText}>{done ? '✓' : step.icon}</Text>
                  </View>
                  {idx < LIFECYCLE.length - 1 && (
                    <View style={[styles.stepLine, done && styles.stepLineDone]} />
                  )}
                  <Text style={[styles.stepLabel, done && styles.stepLabelDone, current && styles.stepLabelCurrent]}>
                    {step.label}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Customer info */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CUSTOMER</Text>
          <View style={styles.infoCard}>
            <InfoRow label="Name"    value={ret.customer_name} colors={colors} />
            <InfoRow label="Phone"   value={ret.customer_phone} colors={colors} />
            <InfoRow label="Address" value={ret.customer_address} colors={colors} />
          </View>
        </View>

        {/* Return details */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>RETURN DETAILS</Text>
          <View style={styles.infoCard}>
            <InfoRow label="Type"   value={ret.return_type === 'exchange' ? 'Exchange' : 'Return'} colors={colors} />
            <InfoRow label="Reason" value={RETURN_REASON_LABELS[ret.reason]} colors={colors} />
            {ret.sub_reason && <InfoRow label="Details" value={ret.sub_reason} colors={colors} />}
          </View>
        </View>

        {/* Items */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ITEMS ({ret.items.length})</Text>
          {ret.items.map((item, i) => (
            <View key={i} style={styles.itemRow}>
              <Text style={styles.itemBarcode}>{item.barcode}</Text>
              <Text style={styles.itemDesc}>{item.description}</Text>
              <View style={styles.itemRight}>
                <Text style={styles.itemQty}>×{item.quantity}</Text>
                {item.condition && (
                  <Text style={[styles.itemCondition, {
                    color: item.condition === 'good' ? colors.success : item.condition === 'damaged' ? colors.error : colors.warning,
                  }]}>{item.condition.toUpperCase()}</Text>
                )}
              </View>
            </View>
          ))}
        </View>

        {/* Photos */}
        {ret.photos.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>PHOTOS ({ret.photos.length})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
              {ret.photos.map(p => (
                <View key={p.id} style={styles.photoThumb}>
                  <Text style={styles.photoStage}>{p.stage.replace('_', ' ')}</Text>
                  <Text style={styles.photoTime}>
                    {new Date(p.captured_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Reconciliation */}
        {ret.reconciliation && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>RECONCILIATION</Text>
            <View style={[styles.infoCard, {
              borderColor: ret.reconciliation.decision === 'refund' ? colors.success :
                           ret.reconciliation.decision === 'replacement' ? colors.info : colors.error,
            }]}>
              <InfoRow label="Decision"   value={ret.reconciliation.decision.toUpperCase()}
                valueColor={ret.reconciliation.decision === 'refund' ? colors.success : ret.reconciliation.decision === 'replacement' ? colors.info : colors.error}
                colors={colors} />
              <InfoRow label="Condition"  value={ret.reconciliation.condition_at_hub.replace('_', ' ')} colors={colors} />
              {ret.reconciliation.refund_amount != null && (
                <InfoRow label="Refund" value={`₹${ret.reconciliation.refund_amount.toFixed(2)}`} valueColor={colors.success} colors={colors} />
              )}
              {ret.reconciliation.mismatch_notes && <InfoRow label="Notes" value={ret.reconciliation.mismatch_notes} colors={colors} />}
            </View>
          </View>
        )}

      </ScrollView>

      {/* CTA */}
      {ret.status === 'pickup_scheduled' && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('ReturnPickup', { returnId: ret.id })} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Start Pickup</Text>
          </TouchableOpacity>
        </View>
      )}
      {ret.status === 'hub_received' && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('ReturnVerification', { returnId: ret.id })} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Verify & Reconcile</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function InfoRow({ label, value, valueColor, colors }: { label: string; value: string; valueColor?: string; colors: ThemeColors }): React.JSX.Element {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 }}>
      <Text style={{ width: 80, fontSize: 12, color: colors.textMuted, fontWeight: '600' }}>{label}</Text>
      <Text style={[{ flex: 1, fontSize: 13, color: colors.textPrimary, fontWeight: '500' }, valueColor ? { color: valueColor } : {}]}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
  subtitle: { fontSize: 12, color: c.textMuted, marginTop: 1 },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  stepperCard: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, position: 'relative' },
  stepDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.surfaceElevated, borderWidth: 1.5, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: c.success, borderColor: c.success },
  stepDotCurrent: { backgroundColor: c.primary, borderColor: c.primary },
  stepDotText: { fontSize: 14 },
  stepLine: { position: 'absolute', left: 17, top: 36, width: 2, height: 20, backgroundColor: c.border },
  stepLineDone: { backgroundColor: c.success },
  stepLabel: { fontSize: 13, color: c.textMuted, paddingVertical: 10 },
  stepLabelDone: { color: c.success },
  stepLabelCurrent: { color: c.primary, fontWeight: '700' },
  rejectedBanner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: c.errorLight, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.error },
  rejectedIcon: { fontSize: 20, color: c.error },
  rejectedText: { fontSize: 14, color: c.error, fontWeight: '600' },
  failedBanner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: c.warningLight, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.warning },
  failedIcon: { fontSize: 20 },
  failedTitle: { fontSize: 14, fontWeight: '700', color: c.warning },
  failedReason: { fontSize: 12, color: c.warning, marginTop: 2 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  infoCard: { backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: c.border },
  itemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.border, gap: 8 },
  itemBarcode: { fontSize: 11, color: c.textMuted, fontFamily: 'monospace' },
  itemDesc: { flex: 1, fontSize: 13, color: c.textPrimary },
  itemRight: { gap: 2, alignItems: 'flex-end' },
  itemQty: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
  itemCondition: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  photoRow: { gap: 10, paddingRight: 8 },
  photoThumb: { width: 90, height: 90, backgroundColor: c.surfaceElevated, borderRadius: 10, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 4 },
  photoStage: { fontSize: 10, color: c.textSecondary, textAlign: 'center', fontWeight: '600' },
  photoTime: { fontSize: 9, color: c.textMuted },
  footer: { padding: 16, paddingBottom: 28, borderTopWidth: 1, borderTopColor: c.border },
  primaryBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: c.textInverse },
});
