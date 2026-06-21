import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { enqueue } from '../services/syncService';
import SignaturePad from '../components/SignaturePad';
import Button from '../components/Button';
import { Card, SectionHeader } from '../components/Card';
import OfflineBanner from '../components/OfflineBanner';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';
import { insertCashCollection } from '../database/db';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'CashCollection'>;

export default function CashCollectionScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, deliveryAttemptId, codAmount } = route.params;

  const [tendered, setTendered] = useState('');
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const tenderedNum = parseFloat(tendered) || 0;
  const change = tenderedNum - codAmount;
  const isValid = tenderedNum >= codAmount && signatureData;

  const handleSubmit = useCallback(async () => {
    if (!isValid) {
      if (tenderedNum < codAmount) { Alert.alert('Insufficient', `Amount tendered must be at least ₹${codAmount.toFixed(2)}`); return; }
      if (!signatureData) { Alert.alert('Signature Required', 'Capture customer signature for cash receipt'); return; }
    }

    setLoading(true);
    try {
      const cashId = uuid.v4();
      const cash = {
        id: cashId,
        order_id: orderId,
        delivery_attempt_id: deliveryAttemptId,
        amount_due: codAmount,
        amount_tendered: tenderedNum,
        change_returned: change,
        currency: 'INR',
        signature_data: signatureData ?? undefined,
        collected_at: new Date().toISOString(),
      };

      insertCashCollection(cash);

      enqueue({
        local_id: uuid.v4(),
        type: 'cash',
        payload: cash,
        queued_at: new Date().toISOString(),
      });

      Alert.alert('Cash Collected', `₹${codAmount.toFixed(2)} collected. Change: ₹${change.toFixed(2)}`, [
        { text: 'Done', onPress: () => navigation.navigate('TodaysRoute') },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to record cash. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isValid, tenderedNum, codAmount, change, signatureData, orderId, deliveryAttemptId, navigation]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Cash Collection</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Amount Due */}
        <Card style={styles.amountCard}>
          <Text style={styles.amountLabel}>Amount Due (COD)</Text>
          <Text style={styles.amountValue}>₹{codAmount.toFixed(2)}</Text>
        </Card>

        {/* Tendered */}
        <SectionHeader title="Amount Collected" />
        <Card>
          <Text style={styles.fieldLabel}>Cash received from customer</Text>
          <View style={styles.tenderedRow}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.tenderedInput}
              value={tendered}
              onChangeText={setTendered}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
          </View>
          {tendered !== '' && (
            <View style={styles.changeRow}>
              <Text style={styles.changeLabel}>Change to return</Text>
              <Text style={[styles.changeValue, change < 0 && styles.changeNegative]}>
                ₹{Math.abs(change).toFixed(2)} {change < 0 ? '(short)' : ''}
              </Text>
            </View>
          )}
        </Card>

        {/* Quick amounts */}
        <View style={styles.quickAmounts}>
          {[codAmount, Math.ceil(codAmount / 100) * 100, Math.ceil(codAmount / 500) * 500].filter((v, i, a) => a.indexOf(v) === i).map(amt => (
            <TouchableOpacity
              key={amt}
              style={[styles.quickAmt, tenderedNum === amt && styles.quickAmtActive]}
              onPress={() => setTendered(amt.toString())}
            >
              <Text style={[styles.quickAmtText, tenderedNum === amt && styles.quickAmtTextActive]}>
                ₹{amt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Signature */}
        <SectionHeader title="Customer Signature" />
        <Card>
          <SignaturePad onCapture={sig => setSignatureData(sig)} label="Sign to acknowledge receipt" />
          {signatureData && (
            <Text style={styles.sigDone}>✓ Signature captured</Text>
          )}
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={`Confirm — ₹${codAmount.toFixed(2)} Collected`}
          onPress={handleSubmit}
          loading={loading}
          disabled={!isValid}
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
  amountCard: { backgroundColor: c.primary + '15', borderColor: c.primary + '40', alignItems: 'center', paddingVertical: 24 },
  amountLabel: { fontSize: 13, color: c.textSecondary },
  amountValue: { fontSize: 40, fontWeight: '800', color: c.primary },
  fieldLabel: { fontSize: 13, color: c.textSecondary, marginBottom: 8 },
  tenderedRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  currencySymbol: { fontSize: 24, fontWeight: '700', color: c.textSecondary },
  tenderedInput: {
    flex: 1, fontSize: 36, fontWeight: '700', color: c.textPrimary,
    borderBottomWidth: 2, borderBottomColor: c.border, paddingBottom: 4,
  },
  changeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border },
  changeLabel: { fontSize: 14, color: c.textSecondary },
  changeValue: { fontSize: 16, fontWeight: '700', color: c.success },
  changeNegative: { color: c.error },
  quickAmounts: { flexDirection: 'row', gap: 10 },
  quickAmt: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: c.border,
    alignItems: 'center',
  },
  quickAmtActive: { backgroundColor: c.primary, borderColor: c.primary },
  quickAmtText: { fontSize: 15, fontWeight: '700', color: c.textSecondary },
  quickAmtTextActive: { color: c.textInverse },
  sigDone: { marginTop: 8, color: c.success, fontWeight: '600', fontSize: 13, textAlign: 'center' },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
});
