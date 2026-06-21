import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { createReturn, RETURN_REASON_LABELS } from '../services/returnsService';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ReturnType, ReturnReason } from '../types';

type Nav   = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'CreateReturn'>;

const RETURN_TYPES: { value: ReturnType; label: string; icon: string; desc: string }[] = [
  { value: 'return',   label: 'Return',   icon: '↩', desc: 'Customer wants a refund' },
  { value: 'exchange', label: 'Exchange', icon: '↔', desc: 'Customer wants a replacement' },
];

const REASONS = Object.keys(RETURN_REASON_LABELS) as ReturnReason[];

export default function CreateReturnScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, trackingNumber, customerName, customerPhone, customerAddress } = route.params;

  const [returnType, setReturnType] = useState<ReturnType>('return');
  const [reason, setReason] = useState<ReturnReason>('product_issue');
  const [subReason, setSubReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const ret = await createReturn({
        originalOrderId: orderId,
        originalTrackingNumber: trackingNumber,
        returnType,
        reason,
        subReason: subReason.trim() || undefined,
        customerName,
        customerPhone,
        customerAddress,
        items: [{ barcode: 'ITEM-001', description: 'Order Item', quantity: 1 }],
      });

      Alert.alert(
        'Return Created',
        `Return request ${ret.id.slice(-6).toUpperCase()} has been submitted for approval.`,
        [{ text: 'View Return', onPress: () => navigation.replace('ReturnDetail', { returnId: ret.id }) }],
      );
    } catch {
      Alert.alert('Error', 'Failed to create return. Please try again.');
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
        <Text style={styles.title}>Create Return</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Order info */}
          <View style={styles.orderCard}>
            <Text style={styles.orderTracking}>{trackingNumber}</Text>
            <Text style={styles.orderCustomer}>{customerName}</Text>
            <Text style={styles.orderAddress}>📍 {customerAddress}</Text>
          </View>

          {/* Type */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>REQUEST TYPE</Text>
            <View style={styles.typeRow}>
              {RETURN_TYPES.map(t => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.typeCard, returnType === t.value && styles.typeCardSelected]}
                  onPress={() => setReturnType(t.value)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.typeIcon}>{t.icon}</Text>
                  <Text style={[styles.typeLabel, returnType === t.value && styles.typeLabelSelected]}>{t.label}</Text>
                  <Text style={styles.typeDesc}>{t.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Reason */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>REASON</Text>
            {REASONS.map(r => (
              <TouchableOpacity
                key={r}
                style={[styles.reasonRow, reason === r && styles.reasonRowSelected]}
                onPress={() => setReason(r)}
                activeOpacity={0.75}
              >
                <Text style={[styles.reasonLabel, reason === r && styles.reasonLabelSelected]}>{RETURN_REASON_LABELS[r]}</Text>
                {reason === r && <Text style={styles.reasonCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Sub-reason */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ADDITIONAL DETAILS (OPTIONAL)</Text>
            <TextInput
              style={styles.textarea}
              placeholder="Describe the issue in more detail…"
              placeholderTextColor={colors.textMuted}
              value={subReason}
              onChangeText={setSubReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting
              ? <ActivityIndicator color={colors.textInverse} />
              : <Text style={styles.submitText}>Submit Return Request</Text>}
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
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  orderCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 4 },
  orderTracking: { fontSize: 15, fontWeight: '800', color: c.primary },
  orderCustomer: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  orderAddress: { fontSize: 12, color: c.textSecondary },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeCard: { flex: 1, backgroundColor: c.card, borderRadius: 14, padding: 16, alignItems: 'center', gap: 4, borderWidth: 1.5, borderColor: c.border },
  typeCardSelected: { borderColor: c.primary, backgroundColor: c.primary + '12' },
  typeIcon: { fontSize: 28 },
  typeLabel: { fontSize: 15, fontWeight: '700', color: c.textSecondary },
  typeLabelSelected: { color: c.primary },
  typeDesc: { fontSize: 11, color: c.textMuted, textAlign: 'center' },
  reasonRow: { backgroundColor: c.card, borderRadius: 10, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center' },
  reasonRowSelected: { borderColor: c.primary, backgroundColor: c.primary + '10' },
  reasonLabel: { flex: 1, fontSize: 13, color: c.textSecondary },
  reasonLabelSelected: { color: c.textPrimary, fontWeight: '600' },
  reasonCheck: { fontSize: 16, color: c.primary, fontWeight: '700' },
  textarea: { backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: c.textPrimary, minHeight: 90, textAlignVertical: 'top' },
  submitBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  submitText: { fontSize: 16, fontWeight: '800', color: c.textInverse },
});
