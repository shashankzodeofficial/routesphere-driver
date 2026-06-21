import React, { useCallback, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { useOrdersStore } from '../store/ordersStore';
import { useAuthStore } from '../store/authStore';
import { enqueue } from '../services/syncService';
import { getCurrentPosition } from '../services/gpsService';
import {
  callCustomer,
  whatsappCustomer,
  sendRiderStartedNotification,
  sendRiderArrivingNotification,
  sendDeliveryDelayedNotification,
} from '../services/customerNotificationService';
import { NOTIFICATION_TEMPLATES, fillTemplate } from '../constants/notificationTemplates';
import { Card, StatusBadge, SectionHeader } from '../components/Card';
import Button from '../components/Button';
import OfflineBanner from '../components/OfflineBanner';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';
import { insertDeliveryAttempt } from '../database/db';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'OrderDetails'>;

export default function OrderDetailsScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId } = route.params;
  const { orders, activeTrip, updateOrder, updateStop } = useOrdersStore();
  const { user } = useAuthStore();
  const order = orders.find(o => o.id === orderId);
  const [notifying, setNotifying] = useState<string | null>(null);

  const driverName = user ? `${user.first_name} ${user.last_name}` : 'Your rider';

  const startDelivery = useCallback(async () => {
    if (!order || !activeTrip) return;

    const position = await getCurrentPosition();
    const attemptId = String(uuid.v4());

    insertDeliveryAttempt({
      id: attemptId,
      order_id: order.id,
      trip_id: activeTrip.id,
      driver_id: activeTrip.driver?.id ?? '',
      attempt_number: order.attempt_count + 1,
      lat: position?.lat,
      lng: position?.lng,
      accuracy_m: position?.accuracy_m,
      attempted_at: new Date().toISOString(),
    });

    // Run validation engine before proceeding
    navigation.navigate('DeliveryValidation', { orderId: order.id, deliveryAttemptId: attemptId });
  }, [order, activeTrip, navigation]);

  const reportException = useCallback(() => {
    if (!order || !activeTrip) return;
    navigation.navigate('ExceptionManagement', { orderId: order.id, tripId: activeTrip.id });
  }, [order, activeTrip, navigation]);

  const handleCall = () => {
    if (!order) return;
    callCustomer(order.customer.phone);
  };

  const handleWhatsApp = () => {
    if (!order) return;
    const msg = fillTemplate(NOTIFICATION_TEMPLATES.rider_arriving.whatsapp, {
      customer_name: order.customer.name.split(' ')[0],
      tracking_number: order.tracking_number,
      driver_name: driverName,
      address: `${order.customer.address_line1}, ${order.customer.city}`,
      item_count: String(order.packages.length),
      delay_minutes: '0',
    });
    whatsappCustomer(order.customer.phone, msg);
  };

  const handleNotify = useCallback(async (type: 'rider_started' | 'rider_arriving' | 'delivery_delayed') => {
    if (!order) return;

    if (type === 'delivery_delayed') {
      Alert.prompt(
        'Delay Duration',
        'How many minutes is the delivery delayed?',
        async (input) => {
          const mins = parseInt(input ?? '15', 10);
          setNotifying(type);
          try {
            await sendDeliveryDelayedNotification(order, driverName, isNaN(mins) ? 15 : mins);
            Alert.alert('Sent', 'Delay notification sent to customer.');
          } catch {
            Alert.alert('Error', 'Could not send notification. Will retry when online.');
          } finally {
            setNotifying(null);
          }
        },
        'plain-text',
        '15',
        'numeric',
      );
      return;
    }

    setNotifying(type);
    try {
      if (type === 'rider_started') await sendRiderStartedNotification(order, driverName);
      if (type === 'rider_arriving') await sendRiderArrivingNotification(order, driverName);
      Alert.alert('Sent', 'Customer has been notified.');
    } catch {
      Alert.alert('Error', 'Could not send notification. Will retry when online.');
    } finally {
      setNotifying(null);
    }
  }, [order, driverName]);

  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (!order) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.notFound}>Order not found</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.goBack}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const hasPrefsOrInstructions = !!(order.customer.preferences || order.customer.delivery_instructions);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.trackingNum}>{order.tracking_number}</Text>
          <StatusBadge status={order.status} />
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Customer */}
        <SectionHeader title="Customer" />
        <Card style={styles.customerCard}>
          <View style={styles.customerTop}>
            <View style={styles.customerAvatar}>
              <Text style={styles.avatarLetter}>{order.customer.name[0]}</Text>
            </View>
            <View style={styles.customerDetails}>
              <Text style={styles.customerName}>{order.customer.name}</Text>
              <Text style={styles.customerPhone}>{order.customer.phone}</Text>
              <Text style={styles.customerAddr} numberOfLines={2}>
                {order.customer.address_line1}{order.customer.address_line2 ? `, ${order.customer.address_line2}` : ''}, {order.customer.city} {order.customer.pincode}
              </Text>
            </View>
          </View>

          {/* Contact Buttons */}
          <View style={styles.contactRow}>
            <TouchableOpacity style={styles.callBtn} onPress={handleCall} activeOpacity={0.8}>
              <Text style={styles.contactIcon}>📞</Text>
              <Text style={styles.contactLabel}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.waBtn} onPress={handleWhatsApp} activeOpacity={0.8}>
              <Text style={styles.contactIcon}>💬</Text>
              <Text style={styles.contactLabel}>WhatsApp</Text>
            </TouchableOpacity>
            {hasPrefsOrInstructions && (
              <TouchableOpacity
                style={styles.prefsBtn}
                onPress={() => navigation.navigate('CustomerPreferences', { orderId: order.id })}
                activeOpacity={0.8}
              >
                <Text style={styles.contactIcon}>⚙️</Text>
                <Text style={styles.contactLabel}>Prefs</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* Delivery Instructions */}
        {order.customer.delivery_instructions && (
          <Card style={styles.instructionsCard}>
            <Text style={styles.instructionsIcon}>📋</Text>
            <Text style={styles.instructionsText}>{order.customer.delivery_instructions}</Text>
          </Card>
        )}

        {/* Customer Preference Flags */}
        {order.customer.preferences && (
          <Card style={styles.prefFlagsCard}>
            {order.customer.preferences.call_before_delivery && <PrefFlag icon="📞" label="Call before delivery" styles={styles} />}
            {order.customer.preferences.leave_with_security && <PrefFlag icon="🛡️" label="Leave with security" styles={styles} />}
            {order.customer.preferences.avoid_afternoon_delivery && <PrefFlag icon="🌅" label="Avoid afternoon" styles={styles} />}
            {order.customer.preferences.fragile_handling && <PrefFlag icon="🥚" label="Handle with care" styles={styles} />}
            {order.customer.preferences.gate_code && <PrefFlag icon="🔑" label={`Gate code: ${order.customer.preferences.gate_code}`} styles={styles} />}
          </Card>
        )}

        {/* Notify Customer */}
        <SectionHeader title="Notify Customer" />
        <Card style={styles.notifyCard}>
          <NotifyButton
            icon="🚴"
            label="Rider Started"
            sublabel="Route has started"
            loading={notifying === 'rider_started'}
            onPress={() => handleNotify('rider_started')}
            colors={colors}
            styles={styles}
          />
          <NotifyButton
            icon="📍"
            label="Arriving Soon"
            sublabel="~10 minutes away"
            loading={notifying === 'rider_arriving'}
            onPress={() => handleNotify('rider_arriving')}
            colors={colors}
            styles={styles}
          />
          <NotifyButton
            icon="⏳"
            label="Running Late"
            sublabel="Specify delay"
            loading={notifying === 'delivery_delayed'}
            onPress={() => handleNotify('delivery_delayed')}
            colors={colors}
            styles={styles}
          />
        </Card>

        {/* Order Details */}
        <SectionHeader title="Order" />
        <Card style={styles.infoCard}>
          <Row label="Payment" value={order.payment_type === 'cod' ? `COD — ₹${order.cod_amount.toFixed(2)}` : order.payment_type === 'digital' ? 'Digital' : 'Prepaid'} valueColor={order.payment_type === 'cod' ? colors.warning : colors.success} styles={styles} />
          {order.weight_kg > 0 && <Row label="Weight" value={`${order.weight_kg} kg`} styles={styles} />}
          <Row label="Packages" value={`${order.packages.length} item${order.packages.length !== 1 ? 's' : ''}`} styles={styles} />
          <Row label="Attempts" value={`${order.attempt_count} of ${order.max_attempts}`} styles={styles} />
          {order.notes && <Row label="Notes" value={order.notes} styles={styles} />}
        </Card>

        {/* Packages */}
        {order.packages.length > 0 && (
          <>
            <SectionHeader title="Packages" />
            {order.packages.map((pkg, i) => (
              <Card key={pkg.barcode ?? i} style={styles.pkgCard}>
                <View style={styles.pkgRow}>
                  <Text style={styles.pkgId}>#{pkg.barcode}</Text>
                  <View style={styles.pkgFlags}>
                    {pkg.is_fragile && <Text style={styles.flag}>🥚 Fragile</Text>}
                    {pkg.is_hazardous && <Text style={[styles.flag, styles.flagDanger]}>⚠️ Hazardous</Text>}
                  </View>
                </View>
                {pkg.description && <Text style={styles.pkgDesc}>{pkg.description}</Text>}
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* Actions */}
      {order.status === 'out_for_delivery' && (
        <View style={styles.actions}>
          <Button label="Exception" onPress={reportException} variant="ghost" size="md" style={styles.exceptionBtn} />
          <Button label="Start Delivery" onPress={startDelivery} size="md" style={styles.deliverBtn} />
        </View>
      )}
    </SafeAreaView>
  );
}

function PrefFlag({ icon, label, styles }: { icon: string; label: string; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.flagRow}>
      <Text style={styles.flagIcon}>{icon}</Text>
      <Text style={styles.flagLabel}>{label}</Text>
    </View>
  );
}

function NotifyButton({ icon, label, sublabel, loading, onPress, colors, styles }: { icon: string; label: string; sublabel: string; loading: boolean; onPress: () => void; colors: ThemeColors; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <TouchableOpacity style={styles.notifyBtn} onPress={onPress} disabled={loading} activeOpacity={0.75}>
      <Text style={styles.notifyIcon}>{icon}</Text>
      <View style={styles.notifyText}>
        <Text style={styles.notifyLabel}>{label}</Text>
        <Text style={styles.notifySub}>{sublabel}</Text>
      </View>
      {loading
        ? <ActivityIndicator size="small" color={colors.primary} />
        : <Text style={styles.notifyArrow}>›</Text>}
    </TouchableOpacity>
  );
}

function Row({ label, value, valueColor, styles }: { label: string; value: string; valueColor?: string; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.rowContainer}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trackingNum: { fontSize: 14, fontWeight: '700', color: c.primary, fontFamily: 'monospace' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  customerCard: { gap: 12 },
  customerTop: { flexDirection: 'row', gap: 12 },
  customerAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontSize: 22, fontWeight: '800', color: c.textInverse },
  customerDetails: { flex: 1, gap: 2 },
  customerName: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
  customerPhone: { fontSize: 13, color: c.textSecondary },
  customerAddr: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  contactRow: { flexDirection: 'row', gap: 8 },
  callBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: c.successLight, borderWidth: 1, borderColor: c.success, borderRadius: 10, paddingVertical: 10 },
  waBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(37,211,102,0.1)', borderWidth: 1, borderColor: '#25D366', borderRadius: 10, paddingVertical: 10 },
  prefsBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingVertical: 10 },
  contactIcon: { fontSize: 16 },
  contactLabel: { fontSize: 13, fontWeight: '700', color: c.textPrimary },
  instructionsCard: { backgroundColor: c.warningLight, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  instructionsIcon: { fontSize: 18, marginTop: 1 },
  instructionsText: { flex: 1, fontSize: 13, color: c.warning, lineHeight: 20 },
  prefFlagsCard: { backgroundColor: 'rgba(210,153,34,0.06)', gap: 0 },
  notifyCard: { gap: 0 },
  infoCard: { gap: 0 },
  pkgCard: { paddingVertical: 10 },
  pkgRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pkgId: { fontSize: 13, fontWeight: '700', color: c.textPrimary, fontFamily: 'monospace' },
  pkgFlags: { flexDirection: 'row', gap: 6 },
  flag: { fontSize: 11, color: c.warning, fontWeight: '600' },
  flagDanger: { color: c.error },
  pkgDesc: { fontSize: 12, color: c.textMuted, marginTop: 4 },
  actions: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
  exceptionBtn: { flex: 1 },
  deliverBtn: { flex: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  notFound: { fontSize: 18, color: c.textPrimary },
  goBack: { color: c.primary, fontSize: 15, fontWeight: '600' },
  // PrefFlag styles
  flagRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  flagIcon: { fontSize: 14 },
  flagLabel: { fontSize: 12, color: c.warning, fontWeight: '600' },
  // NotifyButton styles
  notifyBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  notifyIcon: { fontSize: 22, width: 32, textAlign: 'center' },
  notifyText: { flex: 1 },
  notifyLabel: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  notifySub: { fontSize: 12, color: c.textSecondary, marginTop: 1 },
  notifyArrow: { fontSize: 20, color: c.textMuted },
  // Row styles
  rowContainer: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border },
  rowLabel: { fontSize: 13, color: c.textSecondary, flex: 1 },
  rowValue: { fontSize: 13, color: c.textPrimary, flex: 2, textAlign: 'right', fontWeight: '500' },
});
