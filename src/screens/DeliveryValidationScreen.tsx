import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { runDeliveryValidation, getFailedCheckNames } from '../services/deliveryValidationEngine';
import { useOrdersStore } from '../store/ordersStore';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ValidationResult, ValidationStatus } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'DeliveryValidation'>;

const STATUS_ICON: Record<ValidationStatus, string> = {
  passed:  '✓',
  warning: '⚠',
  failed:  '✕',
};

export default function DeliveryValidationScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, deliveryAttemptId } = route.params;

  const { orders, activeTrip } = useOrdersStore();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const checkStyles = useMemo(() => makeCheckStyles(colors), [colors]);
  const order = orders.find(o => o.id === orderId);

  const STATUS_COLOR: Record<ValidationStatus, string> = {
    passed:  colors.success,
    warning: colors.warning,
    failed:  colors.error,
  };

  const [result, setResult] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!order || !activeTrip || !user) { setLoading(false); return; }

    runDeliveryValidation(order, activeTrip, user.id)
      .then(setResult)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleProceed = () => {
    if (!result) return;
    navigation.replace('OTPDelivery', { orderId, deliveryAttemptId });
  };

  const handleOverride = () => {
    if (!result) return;
    navigation.navigate('SupervisorOverride', {
      orderId,
      deliveryAttemptId,
      validationId: result.validation_id,
      failedChecks: getFailedCheckNames(result.checks),
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Running validation checks…</Text>
          <Text style={styles.loadingSubText}>Verifying GPS, radius, and device integrity</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !result || !order) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Validation Error</Text>
          <Text style={styles.errorText}>{error ?? 'Could not run validation. Please try again.'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.retryText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { checks, overall_status, can_proceed, requires_override } = result;

  const overallColor = STATUS_COLOR[overall_status];
  const overallIcon  = STATUS_ICON[overall_status];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Delivery Validation</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Overall Status Banner */}
        <View style={[styles.banner, { backgroundColor: `${overallColor}18`, borderColor: overallColor }]}>
          <Text style={[styles.bannerIcon, { color: overallColor }]}>{overallIcon}</Text>
          <View style={styles.bannerText}>
            <Text style={[styles.bannerTitle, { color: overallColor }]}>
              {overall_status === 'passed'  ? 'All checks passed'   :
               overall_status === 'warning' ? 'Proceed with caution' :
               'Validation failed'}
            </Text>
            <Text style={styles.bannerSub}>
              {overall_status === 'passed'  ? 'Delivery can proceed normally.' :
               overall_status === 'warning' ? 'Some checks raised warnings.' :
               requires_override ? 'Supervisor override required.' : 'Cannot proceed.'}
            </Text>
          </View>
        </View>

        {/* Delivery Address */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <View style={styles.addrCard}>
            <Text style={styles.addrName}>{order.customer.name}</Text>
            <Text style={styles.addrText}>{order.customer.address_line1}, {order.customer.city}</Text>
          </View>
        </View>

        {/* Validation Checks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Checks</Text>

          <CheckRow
            icon="📍"
            label="Delivery Radius"
            status={checks.radius.status}
            detail={
              checks.radius.distance_m > 0
                ? `${checks.radius.distance_m}m from address (max ${checks.radius.max_hard_fail_m}m)`
                : 'Customer coordinates unavailable'
            }
            checkStyles={checkStyles}
            STATUS_COLOR={STATUS_COLOR}
          />
          <CheckRow
            icon="🛰️"
            label="GPS Accuracy"
            status={checks.gps.status}
            detail={
              checks.gps.is_mocked
                ? 'Mock location detected!'
                : `${checks.gps.accuracy_m}m accuracy (max ${checks.gps.max_accuracy_m}m)`
            }
            checkStyles={checkStyles}
            STATUS_COLOR={STATUS_COLOR}
          />
          <CheckRow
            icon="⭕"
            label="Geofence Entry"
            status={checks.geofence.status}
            detail={
              checks.geofence.entered_zone
                ? `Entered ${checks.geofence.zone_radius_m}m zone ✓`
                : `${checks.geofence.distance_m}m from zone boundary`
            }
            checkStyles={checkStyles}
            STATUS_COLOR={STATUS_COLOR}
          />
          <CheckRow
            icon="🕐"
            label="Time Window"
            status={checks.timestamp.status}
            detail={
              checks.timestamp.is_within_window
                ? `${checks.timestamp.current_hour}:00 — within allowed hours`
                : `${checks.timestamp.current_hour}:00 is outside ${checks.timestamp.allowed_start_hour}:00–${checks.timestamp.allowed_end_hour}:00`
            }
            checkStyles={checkStyles}
            STATUS_COLOR={STATUS_COLOR}
          />
          <CheckRow
            icon="📱"
            label="Device Integrity"
            status={checks.device.status}
            detail={
              checks.device.is_emulator       ? 'Running on emulator' :
              checks.device.gps_is_mocked     ? 'Mock GPS detected'   :
              checks.device.has_mock_location ? 'Mock location active' :
              'Device checks passed'
            }
            checkStyles={checkStyles}
            STATUS_COLOR={STATUS_COLOR}
          />
        </View>

        {/* Location Mismatch Alert */}
        {checks.radius.status !== 'passed' && (
          <View style={styles.mismatchAlert}>
            <Text style={styles.mismatchIcon}>📍</Text>
            <View style={styles.mismatchContent}>
              <Text style={styles.mismatchTitle}>Location Mismatch</Text>
              <Text style={styles.mismatchText}>
                You are {checks.radius.distance_m}m from the delivery address. Move closer or request a supervisor override if the address is incorrect.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        {can_proceed ? (
          <TouchableOpacity style={styles.proceedBtn} onPress={handleProceed} activeOpacity={0.85}>
            <Text style={styles.proceedText}>Proceed to Delivery</Text>
          </TouchableOpacity>
        ) : requires_override ? (
          <TouchableOpacity style={styles.overrideBtn} onPress={handleOverride} activeOpacity={0.85}>
            <Text style={styles.overrideText}>Request Supervisor Override</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function CheckRow({ icon, label, status, detail, checkStyles, STATUS_COLOR }: {
  icon: string; label: string; status: ValidationStatus; detail: string;
  checkStyles: ReturnType<typeof makeCheckStyles>;
  STATUS_COLOR: Record<ValidationStatus, string>;
}): React.JSX.Element {
  const color = STATUS_COLOR[status];
  return (
    <View style={checkStyles.row}>
      <Text style={checkStyles.rowIcon}>{icon}</Text>
      <View style={checkStyles.rowContent}>
        <Text style={checkStyles.rowLabel}>{label}</Text>
        <Text style={checkStyles.rowDetail}>{detail}</Text>
      </View>
      <View style={[checkStyles.badge, { backgroundColor: `${color}20`, borderColor: color }]}>
        <Text style={[checkStyles.badgeText, { color }]}>{STATUS_ICON[status]}</Text>
      </View>
    </View>
  );
}

const makeCheckStyles = (c: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  rowIcon: { fontSize: 20, width: 28, textAlign: 'center' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  rowDetail: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  badge: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 14, fontWeight: '800' },
});

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  loadingText: { fontSize: 16, fontWeight: '600', color: c.textPrimary, marginTop: 16 },
  loadingSubText: { fontSize: 13, color: c.textSecondary, textAlign: 'center' },
  errorIcon: { fontSize: 48 },
  errorTitle: { fontSize: 20, fontWeight: '700', color: c.textPrimary },
  errorText: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
  retryBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 14, backgroundColor: c.surfaceElevated, borderRadius: 12 },
  retryText: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1.5 },
  bannerIcon: { fontSize: 28, fontWeight: '800' },
  bannerText: { flex: 1 },
  bannerTitle: { fontSize: 16, fontWeight: '700' },
  bannerSub: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
  section: { gap: 0 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: c.textMuted, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
  addrCard: { backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border },
  addrName: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  addrText: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
  mismatchAlert: { flexDirection: 'row', gap: 12, backgroundColor: c.errorLight, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.error },
  mismatchIcon: { fontSize: 22 },
  mismatchContent: { flex: 1 },
  mismatchTitle: { fontSize: 14, fontWeight: '700', color: c.error },
  mismatchText: { fontSize: 13, color: c.error, marginTop: 4, lineHeight: 18, opacity: 0.85 },
  actions: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
  proceedBtn: { backgroundColor: c.success, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  proceedText: { fontSize: 16, fontWeight: '700', color: c.white },
  overrideBtn: { backgroundColor: c.warningLight, borderRadius: 14, paddingVertical: 18, alignItems: 'center', borderWidth: 1, borderColor: c.warning },
  overrideText: { fontSize: 16, fontWeight: '700', color: c.warning },
  backBtn: { backgroundColor: c.surfaceElevated, borderRadius: 14, paddingVertical: 18, alignItems: 'center', borderWidth: 1, borderColor: c.border },
  backBtnText: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
});
