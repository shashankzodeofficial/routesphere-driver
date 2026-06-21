import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { useOrdersStore } from '../store/ordersStore';
import { callCustomer, whatsappCustomer } from '../services/customerNotificationService';
import { NOTIFICATION_TEMPLATES, fillTemplate } from '../constants/notificationTemplates';
import { Card, SectionHeader } from '../components/Card';
import Button from '../components/Button';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'CustomerPreferences'>;

export default function CustomerPreferencesScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId } = route.params;
  const { orders } = useOrdersStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const prefStyles = useMemo(() => makePrefStyles(colors), [colors]);
  const order = orders.find(o => o.id === orderId);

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

  const { customer } = order;
  const prefs = customer.preferences;

  const handleCall = () => callCustomer(customer.phone);

  const handleWhatsApp = () => {
    const msg = fillTemplate(NOTIFICATION_TEMPLATES.rider_arriving.whatsapp, {
      customer_name: customer.name.split(' ')[0],
      tracking_number: order.tracking_number,
      driver_name: 'your rider',
      address: `${customer.address_line1}, ${customer.city}`,
      item_count: String(order.packages.length),
      delay_minutes: '0',
    });
    whatsappCustomer(customer.phone, msg);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Customer Preferences</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Customer Contact */}
        <SectionHeader title="Contact" />
        <Card style={styles.card}>
          <Text style={styles.customerName}>{customer.name}</Text>
          <Text style={styles.phone}>{customer.phone}</Text>
          <View style={styles.contactBtns}>
            <TouchableOpacity style={styles.callBtn} onPress={handleCall} activeOpacity={0.8}>
              <Text style={styles.contactIcon}>📞</Text>
              <Text style={styles.contactLabel}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.waBtn} onPress={handleWhatsApp} activeOpacity={0.8}>
              <Text style={styles.contactIcon}>💬</Text>
              <Text style={styles.contactLabel}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Delivery Instructions */}
        {customer.delivery_instructions && (
          <>
            <SectionHeader title="Delivery Instructions" />
            <Card style={styles.instructionsCard}>
              <Text style={styles.instructionsIcon}>📋</Text>
              <Text style={styles.instructionsText}>{customer.delivery_instructions}</Text>
            </Card>
          </>
        )}

        {/* Preferences */}
        {prefs && (
          <>
            <SectionHeader title="Preferences" />
            <Card style={styles.card}>
              <PrefRow
                icon="📞"
                label="Call before delivery"
                active={prefs.call_before_delivery}
                prefStyles={prefStyles}
              />
              <PrefRow
                icon="🛡️"
                label="Leave with security if absent"
                active={prefs.leave_with_security}
                prefStyles={prefStyles}
              />
              <PrefRow
                icon="🌅"
                label="Avoid afternoon delivery"
                active={prefs.avoid_afternoon_delivery}
                prefStyles={prefStyles}
              />
              <PrefRow
                icon="📦"
                label="Requires fragile handling"
                active={prefs.fragile_handling}
                prefStyles={prefStyles}
              />
              {prefs.preferred_delivery_time && (
                <PrefRow
                  icon="🕐"
                  label={`Preferred time: ${prefs.preferred_delivery_time}`}
                  active
                  prefStyles={prefStyles}
                />
              )}
              {prefs.preferred_contact_method && (
                <PrefRow
                  icon="💬"
                  label={`Contact via: ${prefs.preferred_contact_method}`}
                  active
                  prefStyles={prefStyles}
                />
              )}
            </Card>
          </>
        )}

        {/* Access Info */}
        {(prefs?.gate_code || prefs?.landmark) && (
          <>
            <SectionHeader title="Access Information" />
            <Card style={styles.card}>
              {prefs.gate_code && (
                <View style={styles.accessRow}>
                  <Text style={styles.accessLabel}>Gate / Door Code</Text>
                  <Text style={styles.accessValue}>{prefs.gate_code}</Text>
                </View>
              )}
              {prefs.landmark && (
                <View style={styles.accessRow}>
                  <Text style={styles.accessLabel}>Landmark</Text>
                  <Text style={styles.accessValue}>{prefs.landmark}</Text>
                </View>
              )}
            </Card>
          </>
        )}

        {/* Custom Instructions */}
        {prefs?.custom_instructions && (
          <>
            <SectionHeader title="Custom Notes" />
            <Card style={styles.notesCard}>
              <Text style={styles.notesText}>{prefs.custom_instructions}</Text>
            </Card>
          </>
        )}

        {/* No preferences fallback */}
        {!prefs && !customer.delivery_instructions && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>ℹ️</Text>
            <Text style={styles.emptyText}>No special preferences on file for this customer.</Text>
          </Card>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

function PrefRow({ icon, label, active, prefStyles }: { icon: string; label: string; active: boolean; prefStyles: ReturnType<typeof makePrefStyles> }): React.JSX.Element {
  return (
    <View style={prefStyles.row}>
      <Text style={prefStyles.icon}>{icon}</Text>
      <Text style={[prefStyles.label, !active && prefStyles.inactive]}>{label}</Text>
      <Text style={[prefStyles.badge, active ? prefStyles.yes : prefStyles.no]}>
        {active ? 'YES' : 'NO'}
      </Text>
    </View>
  );
}

const makePrefStyles = (c: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: c.border },
  icon: { fontSize: 16, width: 24 },
  label: { flex: 1, fontSize: 13, color: c.textPrimary },
  inactive: { color: c.textMuted },
  badge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  yes: { backgroundColor: c.successLight, color: c.success },
  no: { backgroundColor: c.surfaceElevated, color: c.textMuted },
});

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 8 },
  card: { gap: 0 },
  customerName: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginBottom: 4 },
  phone: { fontSize: 14, color: c.textSecondary, marginBottom: 16 },
  contactBtns: { flexDirection: 'row', gap: 12 },
  callBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.successLight, borderWidth: 1, borderColor: c.success, borderRadius: 10, paddingVertical: 12 },
  waBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(37,211,102,0.12)', borderWidth: 1, borderColor: '#25D366', borderRadius: 10, paddingVertical: 12 },
  contactIcon: { fontSize: 18 },
  contactLabel: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  instructionsCard: { backgroundColor: c.warningLight, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  instructionsIcon: { fontSize: 20, marginTop: 1 },
  instructionsText: { flex: 1, fontSize: 14, color: c.warning, lineHeight: 22 },
  accessRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border },
  accessLabel: { fontSize: 13, color: c.textSecondary },
  accessValue: { fontSize: 14, fontWeight: '700', color: c.primary, fontFamily: 'monospace' },
  notesCard: { backgroundColor: c.infoLight },
  notesText: { fontSize: 14, color: c.info, lineHeight: 22 },
  emptyCard: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyIcon: { fontSize: 32 },
  emptyText: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  notFound: { fontSize: 18, color: c.textPrimary },
  goBack: { color: c.primary, fontSize: 15, fontWeight: '600' },
});
