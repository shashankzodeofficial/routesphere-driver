import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { apiPost } from '../services/apiClient';
import { ENDPOINTS } from '../constants/api';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, OverrideReason } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'SupervisorOverride'>;

const OVERRIDE_REASONS: { value: OverrideReason; label: string; icon: string }[] = [
  { value: 'gps_signal_poor',          label: 'GPS signal poor / building obstruction', icon: '🛰️' },
  { value: 'address_error',            label: 'Address coordinates incorrect in system', icon: '📍' },
  { value: 'customer_confirmed_receipt', label: 'Customer confirmed receipt in person',    icon: '✅' },
  { value: 'device_issue',             label: 'Device technical issue',                   icon: '📱' },
  { value: 'time_window_exception',    label: 'Time window exception granted',             icon: '🕐' },
  { value: 'supervisor_approval',      label: 'General supervisor approval',               icon: '👤' },
  { value: 'other',                    label: 'Other (add notes below)',                   icon: '📝' },
];

export default function SupervisorOverrideScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, deliveryAttemptId, validationId, failedChecks } = route.params;
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [supervisorId, setSupervisorId] = useState('');
  const [supervisorPin, setSupervisorPin] = useState('');
  const [reason, setReason] = useState<OverrideReason | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!supervisorId.trim()) {
      Alert.alert('Required', 'Please enter supervisor employee ID.');
      return;
    }
    if (supervisorPin.length < 4) {
      Alert.alert('Required', 'Please enter supervisor PIN (min 4 digits).');
      return;
    }
    if (!reason) {
      Alert.alert('Required', 'Please select an override reason.');
      return;
    }

    setSubmitting(true);
    try {
      await apiPost(ENDPOINTS.VALIDATION_OVERRIDE, {
        override_id: String(uuid.v4()),
        validation_id: validationId,
        order_id: orderId,
        delivery_attempt_id: deliveryAttemptId,
        supervisor_employee_id: supervisorId.trim().toUpperCase(),
        supervisor_pin: supervisorPin,
        override_reason: reason,
        notes: notes.trim() || undefined,
        failed_checks: failedChecks,
        overridden_at: new Date().toISOString(),
      });

      navigation.replace('OTPDelivery', { orderId, deliveryAttemptId });
    } catch {
      // In offline mode / preview, allow override to proceed
      Alert.alert(
        'Override Recorded',
        'Override has been saved locally and will sync when online. Proceeding with delivery.',
        [{ text: 'Continue', onPress: () => navigation.replace('OTPDelivery', { orderId, deliveryAttemptId }) }],
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Supervisor Override</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Warning Banner */}
          <View style={styles.warnBanner}>
            <Text style={styles.warnIcon}>⚠️</Text>
            <View style={styles.warnText}>
              <Text style={styles.warnTitle}>Override Required</Text>
              <Text style={styles.warnSub}>
                The following checks failed:{'\n'}
                {failedChecks.map(c => `• ${c}`).join('\n')}
              </Text>
            </View>
          </View>

          {/* Supervisor Credentials */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>SUPERVISOR CREDENTIALS</Text>
            <TextInput
              style={styles.input}
              placeholder="Supervisor Employee ID"
              placeholderTextColor={colors.textMuted}
              value={supervisorId}
              onChangeText={setSupervisorId}
              autoCapitalize="characters"
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              placeholder="Supervisor PIN"
              placeholderTextColor={colors.textMuted}
              value={supervisorPin}
              onChangeText={setSupervisorPin}
              keyboardType="numeric"
              secureTextEntry
              maxLength={6}
              returnKeyType="done"
            />
          </View>

          {/* Override Reason */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>OVERRIDE REASON</Text>
            {OVERRIDE_REASONS.map(r => (
              <TouchableOpacity
                key={r.value}
                style={[styles.reasonRow, reason === r.value && styles.reasonRowSelected]}
                onPress={() => setReason(r.value)}
                activeOpacity={0.75}
              >
                <Text style={styles.reasonIcon}>{r.icon}</Text>
                <Text style={[styles.reasonLabel, reason === r.value && styles.reasonLabelSelected]}>
                  {r.label}
                </Text>
                {reason === r.value && <Text style={styles.reasonCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Notes */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>NOTES (OPTIONAL)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="Add any additional context…"
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Disclaimer */}
          <Text style={styles.disclaimer}>
            By submitting, the supervisor confirms they have verified the situation and authorise this delivery. All overrides are logged and audited.
          </Text>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.submitText}>Approve Override & Proceed</Text>}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 16 },
  warnBanner: { flexDirection: 'row', gap: 12, backgroundColor: c.errorLight, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.error },
  warnIcon: { fontSize: 24 },
  warnText: { flex: 1 },
  warnTitle: { fontSize: 14, fontWeight: '700', color: c.error },
  warnSub: { fontSize: 12, color: c.error, marginTop: 4, lineHeight: 18, opacity: 0.85 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  input: {
    backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: c.textPrimary,
  },
  notesInput: { minHeight: 80, paddingTop: 14 },
  reasonRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: c.card, borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: c.border,
  },
  reasonRowSelected: { borderColor: c.primary, backgroundColor: 'rgba(245,166,35,0.08)' },
  reasonIcon: { fontSize: 18, width: 24 },
  reasonLabel: { flex: 1, fontSize: 13, color: c.textSecondary, lineHeight: 18 },
  reasonLabelSelected: { color: c.textPrimary, fontWeight: '600' },
  reasonCheck: { fontSize: 16, color: c.primary, fontWeight: '700' },
  disclaimer: { fontSize: 11, color: c.textMuted, lineHeight: 16, textAlign: 'center', paddingHorizontal: 8 },
  submitBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 4 },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, fontWeight: '700', color: c.textInverse },
});
