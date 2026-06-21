import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { getReturnById, reconcile, addReturnPhoto } from '../services/returnsService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ReturnRequest, ReconciliationDecision, ReconciliationRecord } from '../types';

type Nav   = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ReturnVerification'>;

type Condition = ReconciliationRecord['condition_at_hub'];

export default function ReturnVerificationScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const DECISIONS: { value: ReconciliationDecision; label: string; icon: string; color: string; desc: string }[] = [
    { value: 'refund',       label: 'Issue Refund',      icon: '💰', color: colors.success, desc: 'Item in acceptable condition — process refund' },
    { value: 'replacement',  label: 'Send Replacement',  icon: '🔄', color: colors.info,    desc: 'Item defective — send replacement to customer' },
    { value: 'rejection',    label: 'Reject Return',     icon: '✕',  color: colors.error,   desc: 'Return does not meet policy — reject request' },
  ];

  const CONDITIONS: { value: Condition; label: string; color: string }[] = [
    { value: 'good',        label: 'Good Condition',   color: colors.success },
    { value: 'damaged',     label: 'Damaged',          color: colors.warning },
    { value: 'wrong_item',  label: 'Wrong Item',       color: colors.error },
    { value: 'missing',     label: 'Missing / Incomplete', color: colors.error },
  ];

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { returnId } = route.params;
  const { user } = useAuthStore();

  const [ret, setRet] = useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<ReconciliationDecision>('refund');
  const [condition, setCondition] = useState<Condition>('good');
  const [mismatchNotes, setMismatchNotes] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [hubPhotos, setHubPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getReturnById(returnId).then(r => { setRet(r); setLoading(false); });
  }, [returnId]);

  const handleCaptureHubPhoto = () => {
    navigation.navigate('PhotoCapture', {
      entityType: 'return',
      entityId: returnId,
      photoType: 'pod_delivery',
      onCapture: async (photoId, cdnUrl) => {
        if (user) await addReturnPhoto(returnId, { stage: 'hub_verification', photoId, cdnUrl, capturedBy: user.id });
        setHubPhotos(prev => [...prev, photoId]);
      },
    });
  };

  const handleSubmit = async () => {
    if (!ret || !user) return;
    if (condition !== 'good' && !mismatchNotes.trim()) {
      Alert.alert('Notes Required', 'Please describe the condition mismatch.');
      return;
    }
    setSubmitting(true);
    try {
      await reconcile(ret, {
        decision,
        conditionAtHub: condition,
        mismatchNotes: mismatchNotes.trim() || undefined,
        refundAmount: refundAmount ? parseFloat(refundAmount) : undefined,
        verifiedBy: user.id,
      });
      Alert.alert(
        'Reconciliation Complete',
        `Decision: ${decision.toUpperCase()}. The return has been processed.`,
        [{ text: 'Done', onPress: () => navigation.navigate('ReturnsList') }],
      );
    } catch {
      Alert.alert('Error', 'Could not submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !ret) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></SafeAreaView>;
  }

  const isMismatch = condition !== 'good';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Hub Verification</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Return summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTracking}>{ret.original_tracking_number}</Text>
            <Text style={styles.summaryCustomer}>{ret.customer_name} · {ret.items.length} item{ret.items.length !== 1 ? 's' : ''}</Text>
            <Text style={styles.summaryType}>{ret.return_type === 'exchange' ? '↔ Exchange' : '↩ Return'}</Text>
          </View>

          {/* Items at hub */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ITEMS RECEIVED</Text>
            {ret.items.map((item, i) => (
              <View key={i} style={styles.itemRow}>
                <Text style={styles.itemDesc}>{item.description}</Text>
                <Text style={styles.itemMeta}>{item.barcode} · ×{item.quantity}</Text>
              </View>
            ))}
          </View>

          {/* Condition */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>CONDITION AT HUB</Text>
            <View style={styles.conditionGrid}>
              {CONDITIONS.map(c => (
                <TouchableOpacity
                  key={c.value}
                  style={[styles.conditionCard, condition === c.value && { borderColor: c.color, backgroundColor: c.color + '15' }]}
                  onPress={() => setCondition(c.value)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.conditionLabel, condition === c.value && { color: c.color, fontWeight: '700' }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Mismatch notes */}
          {isMismatch && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>MISMATCH NOTES <Text style={{ color: colors.error }}>*</Text></Text>
              <TextInput
                style={styles.textarea}
                placeholder="Describe the issue in detail…"
                placeholderTextColor={colors.textMuted}
                value={mismatchNotes}
                onChangeText={setMismatchNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          )}

          {/* Hub photo */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>HUB VERIFICATION PHOTOS</Text>
            {hubPhotos.length > 0 ? (
              <View style={styles.photoCaptured}>
                <Text style={styles.photoIcon}>📸</Text>
                <Text style={styles.photoText}>{hubPhotos.length} photo{hubPhotos.length !== 1 ? 's' : ''} captured</Text>
                <TouchableOpacity onPress={handleCaptureHubPhoto}><Text style={styles.addMore}>+ Add</Text></TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.captureBtn} onPress={handleCaptureHubPhoto} activeOpacity={0.8}>
                <Text style={styles.captureIcon}>📷</Text>
                <Text style={styles.captureText}>Capture Hub Photo</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Decision */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>RECONCILIATION DECISION</Text>
            {DECISIONS.map(d => (
              <TouchableOpacity
                key={d.value}
                style={[styles.decisionCard, decision === d.value && { borderColor: d.color, backgroundColor: d.color + '12' }]}
                onPress={() => setDecision(d.value)}
                activeOpacity={0.8}
              >
                <Text style={styles.decisionIcon}>{d.icon}</Text>
                <View style={styles.decisionText}>
                  <Text style={[styles.decisionLabel, decision === d.value && { color: d.color }]}>{d.label}</Text>
                  <Text style={styles.decisionDesc}>{d.desc}</Text>
                </View>
                {decision === d.value && <Text style={[styles.decisionCheck, { color: d.color }]}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Refund amount */}
          {decision === 'refund' && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>REFUND AMOUNT (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter refund amount"
                placeholderTextColor={colors.textMuted}
                value={refundAmount}
                onChangeText={setRefundAmount}
                keyboardType="numeric"
              />
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color={colors.textInverse} />
            : <Text style={styles.submitText}>Complete Reconciliation</Text>}
        </TouchableOpacity>
      </View>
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
  content: { padding: 16, gap: 16, paddingBottom: 16 },
  summaryCard: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border, gap: 4 },
  summaryTracking: { fontSize: 16, fontWeight: '800', color: c.textPrimary },
  summaryCustomer: { fontSize: 13, color: c.textSecondary },
  summaryType: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  itemRow: { backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.border },
  itemDesc: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  itemMeta: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  conditionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  conditionCard: { width: '47%', backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1.5, borderColor: c.border, alignItems: 'center' },
  conditionLabel: { fontSize: 13, fontWeight: '600', color: c.textSecondary, textAlign: 'center' },
  textarea: { backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: c.textPrimary, minHeight: 90, textAlignVertical: 'top' },
  captureBtn: { backgroundColor: c.surfaceElevated, borderRadius: 12, borderWidth: 2, borderColor: c.border, borderStyle: 'dashed', padding: 20, alignItems: 'center', gap: 6 },
  captureIcon: { fontSize: 28 },
  captureText: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  photoCaptured: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.successLight, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.success, gap: 10 },
  photoIcon: { fontSize: 20 },
  photoText: { flex: 1, fontSize: 13, fontWeight: '600', color: c.success },
  addMore: { fontSize: 12, color: c.info, fontWeight: '600' },
  decisionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1.5, borderColor: c.border, gap: 12 },
  decisionIcon: { fontSize: 22, width: 28, textAlign: 'center' },
  decisionText: { flex: 1 },
  decisionLabel: { fontSize: 14, fontWeight: '700', color: c.textPrimary },
  decisionDesc: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  decisionCheck: { fontSize: 18, fontWeight: '800' },
  input: { backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: c.textPrimary },
  footer: { padding: 16, paddingBottom: 28, borderTopWidth: 1, borderTopColor: c.border },
  submitBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  submitText: { fontSize: 16, fontWeight: '800', color: c.textInverse },
});
