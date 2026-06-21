import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { getReturnById, confirmPickup, failPickup, addReturnPhoto, PICKUP_FAIL_LABELS, RETURN_REASON_LABELS } from '../services/returnsService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, ReturnRequest, PickupFailureReason } from '../types';

type Nav   = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ReturnPickup'>;

const FAIL_REASONS: PickupFailureReason[] = ['customer_unavailable', 'missed_pickup', 'partial_pickup', 'customer_refused', 'other'];

export default function ReturnPickupScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { returnId } = route.params;
  const { user } = useAuthStore();

  const [ret, setRet] = useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<'details' | 'photo' | 'confirm' | 'fail'>('details');
  const [photosCaptured, setPhotosCaptured] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<PickupFailureReason>('customer_unavailable');
  const [failNotes, setFailNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getReturnById(returnId).then(r => { setRet(r); setLoading(false); });
  }, [returnId]);

  const handleCapturePhoto = () => {
    // In production this navigates to PhotoCapture screen
    // In preview we simulate a capture
    navigation.navigate('PhotoCapture', {
      entityType: 'return',
      entityId: returnId,
      photoType: 'pod_delivery',
      onCapture: async (photoId, cdnUrl) => {
        if (user) await addReturnPhoto(returnId, { stage: 'pickup_proof', photoId, cdnUrl, capturedBy: user.id });
        setPhotosCaptured(prev => [...prev, photoId]);
        setStep('confirm');
      },
    });
  };

  const handleConfirm = async () => {
    if (!ret || !user) return;
    if (photosCaptured.length === 0) {
      Alert.alert('Photo Required', 'Please capture at least one pickup photo before confirming.');
      return;
    }
    setSubmitting(true);
    const updated = await confirmPickup(ret, user.id);
    setRet(updated);
    setSubmitting(false);
    Alert.alert('Pickup Confirmed', 'Return has been picked up successfully. Head to the hub.', [
      { text: 'View Details', onPress: () => navigation.replace('ReturnDetail', { returnId }) },
    ]);
  };

  const handleFail = async () => {
    if (!ret) return;
    if (!failNotes.trim() && failReason === 'other') {
      Alert.alert('Notes Required', 'Please describe what happened.');
      return;
    }
    setSubmitting(true);
    await failPickup(ret, failReason, failNotes);
    setSubmitting(false);
    Alert.alert('Pickup Failed', 'Failure has been reported to the supervisor.', [
      { text: 'OK', onPress: () => navigation.replace('ReturnDetail', { returnId }) },
    ]);
  };

  if (loading || !ret) {
    return <SafeAreaView style={styles.safe}><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Return Pickup</Text>
        <TouchableOpacity onPress={() => setStep('fail')} style={styles.failBtn}>
          <Text style={styles.failBtnText}>Report Fail</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {step !== 'fail' ? (
            <>
              {/* Customer card */}
              <View style={styles.customerCard}>
                <Text style={styles.customerName}>{ret.customer_name}</Text>
                <Text style={styles.customerAddr}>📍 {ret.customer_address}</Text>
                <Text style={styles.customerPhone}>📞 {ret.customer_phone}</Text>
              </View>

              {/* Return info */}
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Tracking</Text>
                  <Text style={styles.infoValue}>{ret.original_tracking_number}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Reason</Text>
                  <Text style={styles.infoValue}>{RETURN_REASON_LABELS[ret.reason]}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Items</Text>
                  <Text style={styles.infoValue}>{ret.items.map(i => i.description).join(', ')}</Text>
                </View>
              </View>

              {/* Items checklist */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>VERIFY ITEMS FOR PICKUP</Text>
                {ret.items.map((item, i) => (
                  <View key={i} style={styles.itemCheck}>
                    <View style={styles.checkBox}><Text style={styles.checkMark}>✓</Text></View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemDesc}>{item.description}</Text>
                      <Text style={styles.itemBarcode}>{item.barcode} · Qty: {item.quantity}</Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Photo step */}
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>PROOF OF COLLECTION PHOTO</Text>
                {photosCaptured.length > 0 ? (
                  <View style={styles.photoCaptured}>
                    <Text style={styles.photoCapturedIcon}>📸</Text>
                    <Text style={styles.photoCapturedText}>{photosCaptured.length} photo{photosCaptured.length > 1 ? 's' : ''} captured</Text>
                    <TouchableOpacity onPress={handleCapturePhoto}>
                      <Text style={styles.addMoreText}>+ Add more</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.captureBtn} onPress={handleCapturePhoto} activeOpacity={0.8}>
                    <Text style={styles.captureIcon}>📷</Text>
                    <Text style={styles.captureText}>Capture Pickup Photo</Text>
                    <Text style={styles.captureReq}>Required before confirming pickup</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          ) : (
            /* Fail flow */
            <View style={styles.failContent}>
              <View style={styles.failBanner}>
                <Text style={styles.failBannerIcon}>⚠️</Text>
                <Text style={styles.failBannerText}>Report why pickup could not be completed</Text>
              </View>

              <Text style={styles.sectionLabel}>FAILURE REASON</Text>
              {FAIL_REASONS.map(r => (
                <TouchableOpacity key={r} style={[styles.reasonRow, failReason === r && styles.reasonRowSelected]} onPress={() => setFailReason(r)} activeOpacity={0.75}>
                  <Text style={[styles.reasonLabel, failReason === r && styles.reasonLabelSelected]}>{PICKUP_FAIL_LABELS[r]}</Text>
                  {failReason === r && <Text style={styles.reasonCheck}>✓</Text>}
                </TouchableOpacity>
              ))}

              <Text style={[styles.sectionLabel, { marginTop: 8 }]}>NOTES</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Describe what happened…"
                placeholderTextColor={colors.textMuted}
                value={failNotes}
                onChangeText={setFailNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <TouchableOpacity style={styles.failSubmit} onPress={handleFail} disabled={submitting} activeOpacity={0.85}>
                {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.failSubmitText}>Submit Failure Report</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelFail} onPress={() => setStep('details')} activeOpacity={0.75}>
                <Text style={styles.cancelFailText}>Cancel — go back to pickup</Text>
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      {step !== 'fail' && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.confirmBtn, (photosCaptured.length === 0 || submitting) && styles.confirmBtnDisabled]}
            onPress={handleConfirm}
            disabled={photosCaptured.length === 0 || submitting}
            activeOpacity={0.85}
          >
            {submitting ? <ActivityIndicator color={colors.textInverse} /> : <Text style={styles.confirmBtnText}>Confirm Pickup</Text>}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: c.border },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: c.textPrimary },
  failBtn: { backgroundColor: c.errorLight, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: c.error },
  failBtnText: { fontSize: 12, fontWeight: '700', color: c.error },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 16 },
  customerCard: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.primary, gap: 4 },
  customerName: { fontSize: 17, fontWeight: '800', color: c.textPrimary },
  customerAddr: { fontSize: 13, color: c.textSecondary },
  customerPhone: { fontSize: 13, color: c.info },
  infoCard: { backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: c.border },
  infoRow: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border, gap: 8 },
  infoLabel: { width: 70, fontSize: 12, color: c.textMuted, fontWeight: '600' },
  infoValue: { flex: 1, fontSize: 13, color: c.textPrimary },
  section: { gap: 8 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  itemCheck: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.border, gap: 12 },
  checkBox: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' },
  checkMark: { fontSize: 14, color: c.white, fontWeight: '800' },
  itemInfo: { flex: 1 },
  itemDesc: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  itemBarcode: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  captureBtn: { backgroundColor: c.surfaceElevated, borderRadius: 14, borderWidth: 2, borderColor: c.border, borderStyle: 'dashed', padding: 24, alignItems: 'center', gap: 8 },
  captureIcon: { fontSize: 32 },
  captureText: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  captureReq: { fontSize: 12, color: c.textMuted },
  photoCaptured: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.successLight, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.success, gap: 10 },
  photoCapturedIcon: { fontSize: 22 },
  photoCapturedText: { flex: 1, fontSize: 14, fontWeight: '600', color: c.success },
  addMoreText: { fontSize: 12, color: c.info, fontWeight: '600' },
  failContent: { gap: 14 },
  failBanner: { flexDirection: 'row', gap: 10, backgroundColor: c.warningLight, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.warning, alignItems: 'center' },
  failBannerIcon: { fontSize: 22 },
  failBannerText: { flex: 1, fontSize: 13, color: c.warning, fontWeight: '600' },
  reasonRow: { backgroundColor: c.card, borderRadius: 10, padding: 14, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center' },
  reasonRowSelected: { borderColor: c.primary, backgroundColor: c.primary + '12' },
  reasonLabel: { flex: 1, fontSize: 13, color: c.textSecondary },
  reasonLabelSelected: { color: c.textPrimary, fontWeight: '600' },
  reasonCheck: { fontSize: 16, color: c.primary, fontWeight: '700' },
  notesInput: { backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1, borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: c.textPrimary, minHeight: 90 },
  failSubmit: { backgroundColor: c.error, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  failSubmitText: { fontSize: 15, fontWeight: '700', color: c.white },
  cancelFail: { alignItems: 'center', paddingVertical: 12 },
  cancelFailText: { fontSize: 13, color: c.textSecondary },
  footer: { padding: 16, paddingBottom: 28, borderTopWidth: 1, borderTopColor: c.border },
  confirmBtn: { backgroundColor: c.success, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  confirmBtnDisabled: { opacity: 0.4 },
  confirmBtnText: { fontSize: 16, fontWeight: '800', color: c.white },
});
