import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { useOrdersStore } from '../store/ordersStore';
import { getCurrentPosition, isGPSAccuracyAcceptable } from '../services/gpsService';
import { enqueue } from '../services/syncService';
import SignaturePad from '../components/SignaturePad';
import Button from '../components/Button';
import { Card, SectionHeader } from '../components/Card';
import OfflineBanner from '../components/OfflineBanner';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';
import { insertPOD } from '../database/db';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'PODCapture'>;

export default function PODCaptureScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, deliveryAttemptId } = route.params;

  const { orders, updateOrder, updateStop } = useOrdersStore();
  const order = orders.find(o => o.id === orderId);

  const [recipientName, setRecipientName] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [gpsWarning, setGPSWarning] = useState(false);

  const handlePhotoCapture = useCallback(() => {
    navigation.navigate('PhotoCapture', {
      entityType: 'delivery_attempt',
      entityId: deliveryAttemptId,
      photoType: 'pod',
      onCapture: (id: string) => { setPhotoId(id); },
    });
  }, [navigation, deliveryAttemptId]);

  const handleSubmit = useCallback(async () => {
    if (!signatureData && !photoId) {
      Alert.alert('POD Required', 'Capture signature or photo as proof of delivery');
      return;
    }

    setLoading(true);
    try {
      const position = await getCurrentPosition();

      if (position && !isGPSAccuracyAcceptable(position.accuracy_m)) {
        setGPSWarning(true);
      }

      const podId = uuid.v4();
      const pod = {
        id: podId,
        delivery_attempt_id: deliveryAttemptId,
        order_id: orderId,
        pod_type: signatureData ? 'signature' : 'photo' as 'signature' | 'photo',
        recipient_name: recipientName || undefined,
        signature_data: signatureData || undefined,
        photo_id: photoId || undefined,
        lat: position?.lat,
        lng: position?.lng,
        accuracy_m: position?.accuracy_m,
        created_at: new Date().toISOString(),
      };

      insertPOD(pod);

      enqueue({
        local_id: uuid.v4(),
        type: 'pod',
        payload: pod,
        queued_at: new Date().toISOString(),
      });

      // Update order status locally
      updateOrder(orderId, 'delivered');
      updateStop(orderId, 'delivered');

      // If COD, go to cash collection
      if (order?.payment_type === 'cod' && order.cod_amount > 0) {
        navigation.replace('CashCollection', {
          orderId,
          deliveryAttemptId,
          codAmount: order.cod_amount,
        });
      } else {
        // Done — go back to route
        Alert.alert('Delivered!', `${order?.tracking_number ?? 'Order'} marked as delivered.`, [
          { text: 'OK', onPress: () => navigation.navigate('TodaysRoute') },
        ]);
      }
    } catch (error: unknown) {
      Alert.alert('Error', 'Failed to save POD. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [signatureData, photoId, recipientName, orderId, deliveryAttemptId, order, navigation, updateOrder, updateStop]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Proof of Delivery</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.orderRef}>{order?.tracking_number ?? orderId}</Text>

        {gpsWarning && (
          <View style={styles.gpsWarning}>
            <Text style={styles.gpsWarningText}>⚠ GPS accuracy is low. POD will still be recorded.</Text>
          </View>
        )}

        {/* Recipient Name */}
        <SectionHeader title="Recipient" />
        <Card>
          <Text style={styles.fieldLabel}>Received by (optional)</Text>
          <View style={styles.input}>
            <Text
              style={[styles.inputText, !recipientName && styles.placeholder]}
              onPress={() => {
                Alert.prompt?.('Recipient Name', 'Who received this package?', name => setRecipientName(name), 'plain-text', recipientName);
              }}
            >
              {recipientName || 'Tap to enter name…'}
            </Text>
          </View>
        </Card>

        {/* Photo POD */}
        <SectionHeader title="Evidence" />
        <Card>
          <TouchableOpacity style={[styles.photoBtn, photoId && styles.photoBtnDone]} onPress={handlePhotoCapture}>
            <Text style={styles.photoIcon}>{photoId ? '✓' : '⬡'}</Text>
            <View style={styles.photoBtnText}>
              <Text style={[styles.photoBtnLabel, photoId && styles.photoBtnLabelDone]}>
                {photoId ? 'Photo Captured' : 'Take Delivery Photo'}
              </Text>
              <Text style={styles.photoBtnSub}>{photoId ? 'Tap to retake' : 'Recommended'}</Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* Signature */}
        <SectionHeader title="Signature" />
        <Card>
          <SignaturePad
            onCapture={sig => setSignatureData(sig)}
            label="Customer signature"
          />
          {signatureData && (
            <View style={styles.sigCaptured}>
              <Text style={styles.sigCapturedText}>✓ Signature captured</Text>
            </View>
          )}
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Confirm Delivery"
          onPress={handleSubmit}
          loading={loading}
          disabled={!signatureData && !photoId}
        />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  back: { padding: 8 },
  backText: { fontSize: 18, color: c.textSecondary },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  orderRef: { fontSize: 13, color: c.primary, fontWeight: '700', fontFamily: 'monospace', paddingTop: 4 },
  gpsWarning: { backgroundColor: c.warningLight, borderRadius: 10, padding: 12 },
  gpsWarningText: { fontSize: 13, color: c.warning },
  fieldLabel: { fontSize: 13, color: c.textSecondary, marginBottom: 8 },
  input: {
    backgroundColor: c.surfaceElevated, borderRadius: 8, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  inputText: { fontSize: 15, color: c.textPrimary },
  placeholder: { color: c.textMuted },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 16,
    borderWidth: 2, borderColor: c.border, borderStyle: 'dashed',
  },
  photoBtnDone: { borderColor: c.success, borderStyle: 'solid', backgroundColor: c.successLight },
  photoIcon: { fontSize: 28 },
  photoBtnText: { flex: 1 },
  photoBtnLabel: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  photoBtnLabelDone: { color: c.success },
  photoBtnSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  sigCaptured: { marginTop: 8, alignItems: 'center' },
  sigCapturedText: { fontSize: 13, color: c.success, fontWeight: '600' },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
});
