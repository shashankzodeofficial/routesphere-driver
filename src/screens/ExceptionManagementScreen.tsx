import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { useOrdersStore } from '../store/ordersStore';
import { getCurrentPosition } from '../services/gpsService';
import { enqueue } from '../services/syncService';
import Button from '../components/Button';
import { Card, SectionHeader } from '../components/Card';
import OfflineBanner from '../components/OfflineBanner';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';
import { insertException } from '../database/db';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'ExceptionManagement'>;

const EXCEPTION_TYPES = [
  { id: 'customer_absent', label: 'Customer Not Available', icon: '⊘' },
  { id: 'refused_delivery', label: 'Customer Refused', icon: '✕' },
  { id: 'wrong_address', label: 'Wrong Address', icon: '⊛' },
  { id: 'damaged_package', label: 'Package Damaged', icon: '⚠' },
  { id: 'access_issue', label: 'Access Restricted', icon: '⊗' },
  { id: 'other', label: 'Other', icon: '⋯' },
];

export default function ExceptionManagementScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, tripId, deliveryAttemptId } = route.params;

  const { orders, updateOrder, updateStop } = useOrdersStore();
  const order = orders.find(o => o.id === orderId);

  const [selectedType, setSelectedType] = useState('');
  const [notes, setNotes] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [returnRequired, setReturnRequired] = useState(false);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePhotoCapture = useCallback(() => {
    navigation.navigate('PhotoCapture', {
      entityType: 'exception',
      entityId: orderId,
      photoType: 'exception',
      onCapture: (id: string) => setPhotoId(id),
    });
  }, [navigation, orderId]);

  const handleSubmit = useCallback(async () => {
    if (!selectedType) { Alert.alert('Select Type', 'Choose an exception type'); return; }

    setLoading(true);
    try {
      const position = await getCurrentPosition();
      const exceptionId = uuid.v4();

      const exception = {
        id: exceptionId,
        order_id: orderId,
        delivery_attempt_id: deliveryAttemptId ?? null,
        trip_id: tripId,
        exception_type: selectedType,
        status: 'open' as const,
        notes: notes || undefined,
        reschedule_date: rescheduleDate || undefined,
        return_required: returnRequired,
        lat: position?.lat,
        lng: position?.lng,
        photo_id: photoId ?? undefined,
        created_at: new Date().toISOString(),
      };

      insertException(exception);

      enqueue({
        local_id: uuid.v4(),
        type: 'exception',
        payload: exception,
        queued_at: new Date().toISOString(),
      });

      updateOrder(orderId, 'exception');
      updateStop(orderId, 'exception');

      Alert.alert('Exception Recorded', 'This order has been flagged. Supervisor will be notified.', [
        { text: 'OK', onPress: () => navigation.navigate('TodaysRoute') },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to record exception.');
    } finally {
      setLoading(false);
    }
  }, [selectedType, notes, rescheduleDate, returnRequired, photoId, orderId, deliveryAttemptId, tripId, updateOrder, updateStop, navigation]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Report Exception</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.orderRef}>{order?.tracking_number ?? orderId}</Text>
        <Text style={styles.orderCustomer}>{order?.customer.name}</Text>

        {/* Exception Types */}
        <SectionHeader title="Exception Type" />
        <View style={styles.typeGrid}>
          {EXCEPTION_TYPES.map(type => (
            <TouchableOpacity
              key={type.id}
              style={[styles.typeCard, selectedType === type.id && styles.typeCardActive]}
              onPress={() => setSelectedType(type.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.typeIcon}>{type.icon}</Text>
              <Text style={[styles.typeLabel, selectedType === type.id && styles.typeLabelActive]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Notes */}
        <SectionHeader title="Notes" />
        <Card>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Describe what happened (optional)…"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </Card>

        {/* Reschedule */}
        <SectionHeader title="Reschedule" />
        <Card>
          <Text style={styles.fieldLabel}>Preferred delivery date (optional)</Text>
          <TextInput
            style={styles.dateInput}
            value={rescheduleDate}
            onChangeText={setRescheduleDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
          />
        </Card>

        {/* Return Required */}
        <Card>
          <TouchableOpacity style={styles.returnRow} onPress={() => setReturnRequired(r => !r)}>
            <View>
              <Text style={styles.returnLabel}>Return to Hub Required</Text>
              <Text style={styles.returnSub}>Package cannot be left or rescheduled</Text>
            </View>
            <View style={[styles.checkbox, returnRequired && styles.checkboxActive]}>
              {returnRequired && <Text style={styles.checkmark}>✓</Text>}
            </View>
          </TouchableOpacity>
        </Card>

        {/* Photo */}
        <SectionHeader title="Evidence (Optional)" />
        <TouchableOpacity
          style={[styles.photoBtn, photoId && styles.photoBtnDone]}
          onPress={handlePhotoCapture}
        >
          <Text style={styles.photoIcon}>{photoId ? '✓' : '⬡'}</Text>
          <Text style={styles.photoBtnLabel}>{photoId ? 'Photo added' : 'Add photo evidence'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Submit Exception"
          onPress={handleSubmit}
          loading={loading}
          variant="danger"
          disabled={!selectedType}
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
  orderCustomer: { fontSize: 16, fontWeight: '700', color: c.textPrimary, marginTop: 2 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeCard: {
    width: '47%',
    backgroundColor: c.card, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    padding: 14, gap: 8,
  },
  typeCardActive: { backgroundColor: c.error + '15', borderColor: c.error },
  typeIcon: { fontSize: 24 },
  typeLabel: { fontSize: 13, fontWeight: '600', color: c.textSecondary, lineHeight: 18 },
  typeLabelActive: { color: c.error },
  notesInput: { fontSize: 14, color: c.textPrimary, minHeight: 90, lineHeight: 20 },
  fieldLabel: { fontSize: 13, color: c.textSecondary, marginBottom: 8 },
  dateInput: {
    backgroundColor: c.surfaceElevated, borderRadius: 8, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: c.textPrimary,
  },
  returnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  returnLabel: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
  returnSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  checkbox: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: c.border,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: c.error, borderColor: c.error },
  checkmark: { fontSize: 13, color: c.white, fontWeight: '800' },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: c.card, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    padding: 16,
  },
  photoBtnDone: { borderColor: c.success },
  photoIcon: { fontSize: 24 },
  photoBtnLabel: { fontSize: 14, fontWeight: '600', color: c.textSecondary },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
});
