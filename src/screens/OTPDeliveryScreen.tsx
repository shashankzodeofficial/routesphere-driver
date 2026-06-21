import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';
import uuid from 'react-native-uuid';

import { useOrdersStore } from '../store/ordersStore';
import { enqueue } from '../services/syncService';
import { getCurrentPosition } from '../services/gpsService';
import { apiPost } from '../services/apiClient';
import { ENDPOINTS } from '../constants/api';
import Button from '../components/Button';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'OTPDelivery'>;

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SEC = 60;

export default function OTPDeliveryScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { orderId, deliveryAttemptId } = route.params;

  const { orders, activeTrip, updateOrder, updateStop } = useOrdersStore();
  const order = orders.find(o => o.id === orderId);

  const [otp, setOtp] = useState<string[]>(new Array(OTP_LENGTH).fill(''));
  const [otpRequestId, setOtpRequestId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const inputRefs = useRef<Array<TextInput | null>>(new Array(OTP_LENGTH).fill(null));
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    generateOTP();
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, []);

  const startCooldown = () => {
    setResendCooldown(RESEND_COOLDOWN_SEC);
    cooldownRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const generateOTP = useCallback(async () => {
    setGenerating(true);
    try {
      const result = await apiPost<{ request_id: string; expires_in_sec: number }>(
        ENDPOINTS.OTP_GENERATE,
        { order_id: orderId, delivery_attempt_id: deliveryAttemptId, channel: 'sms' },
      );
      setOtpRequestId(result.request_id);
      startCooldown();
    } catch (error: unknown) {
      Alert.alert('Error', 'Could not send OTP. Check connectivity.');
    } finally {
      setGenerating(false);
    }
  }, [orderId, deliveryAttemptId]);

  const handleOtpChange = (text: string, index: number) => {
    const clean = text.replace(/[^0-9]/g, '');
    const next = [...otp];
    next[index] = clean.slice(-1);
    setOtp(next);
    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = useCallback(async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) { Alert.alert('Incomplete', 'Enter all 6 digits'); return; }
    if (!otpRequestId) { Alert.alert('Error', 'OTP not generated. Tap Resend.'); return; }

    Keyboard.dismiss();
    setVerifying(true);

    try {
      const position = await getCurrentPosition();

      await apiPost(ENDPOINTS.OTP_VERIFY, {
        request_id: otpRequestId,
        otp: code,
        delivery_attempt_id: deliveryAttemptId,
        lat: position?.lat,
        lng: position?.lng,
        accuracy_m: position?.accuracy_m,
      });

      // OTP verified → navigate to POD capture
      navigation.replace('PODCapture', { orderId, deliveryAttemptId });
    } catch (error: unknown) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      if (newAttempts >= 3) {
        Alert.alert(
          'Too Many Attempts',
          'OTP failed 3 times. Use signature POD or report an exception.',
          [
            { text: 'Signature POD', onPress: () => navigation.replace('PODCapture', { orderId, deliveryAttemptId }) },
            { text: 'Report Exception', onPress: () => {
                navigation.goBack();
                navigation.navigate('ExceptionManagement', { orderId, tripId: activeTrip?.id ?? '', deliveryAttemptId });
              }},
          ],
        );
      } else {
        setOtp(new Array(OTP_LENGTH).fill(''));
        inputRefs.current[0]?.focus();
        Alert.alert('Wrong OTP', `Incorrect code. ${3 - newAttempts} attempt${3 - newAttempts !== 1 ? 's' : ''} remaining.`);
      }
    } finally {
      setVerifying(false);
    }
  }, [otp, otpRequestId, deliveryAttemptId, orderId, attempts, activeTrip, navigation]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>OTP Verification</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.iconBox}>
          <Text style={styles.icon}>✉</Text>
        </View>
        <Text style={styles.heading}>Enter delivery OTP</Text>
        <Text style={styles.subheading}>
          A 6-digit code has been sent to{'\n'}
          <Text style={styles.phone}>{order?.customer.phone ?? 'customer'}</Text>
        </Text>

        {/* OTP Boxes */}
        <View style={styles.otpRow}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={r => { inputRefs.current[index] = r; }}
              style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
              value={digit}
              onChangeText={text => handleOtpChange(text, index)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
              keyboardType="numeric"
              maxLength={1}
              selectTextOnFocus
              caretHidden
            />
          ))}
        </View>

        {/* Attempt counter */}
        {attempts > 0 && (
          <Text style={styles.attemptsText}>
            {attempts}/3 attempts used
          </Text>
        )}

        <Button
          label="Verify OTP"
          onPress={handleVerify}
          loading={verifying}
          disabled={otp.join('').length < OTP_LENGTH || !otpRequestId}
          style={styles.verifyBtn}
        />

        {/* Resend */}
        <TouchableOpacity
          onPress={generateOTP}
          disabled={generating || resendCooldown > 0}
          style={styles.resend}
        >
          <Text style={[styles.resendText, resendCooldown > 0 && styles.resendDisabled]}>
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
          </Text>
        </TouchableOpacity>

        {/* Skip to Signature */}
        <TouchableOpacity
          onPress={() => navigation.replace('PODCapture', { orderId, deliveryAttemptId })}
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Use Signature Instead</Text>
        </TouchableOpacity>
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
  body: { flex: 1, paddingHorizontal: 32, alignItems: 'center', paddingTop: 32, gap: 16 },
  iconBox: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.primary + '20', alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 32 },
  heading: { fontSize: 22, fontWeight: '800', color: c.textPrimary },
  subheading: { fontSize: 15, color: c.textSecondary, textAlign: 'center', lineHeight: 22 },
  phone: { color: c.primary, fontWeight: '700' },
  otpRow: { flexDirection: 'row', gap: 10, marginVertical: 8 },
  otpBox: {
    width: 48, height: 56, borderRadius: 10,
    backgroundColor: c.surfaceElevated, borderWidth: 2, borderColor: c.border,
    textAlign: 'center', fontSize: 22, fontWeight: '800', color: c.textPrimary,
  },
  otpBoxFilled: { borderColor: c.primary },
  attemptsText: { fontSize: 13, color: c.error },
  verifyBtn: { alignSelf: 'stretch' },
  resend: { paddingVertical: 8 },
  resendText: { fontSize: 15, color: c.primary, fontWeight: '600' },
  resendDisabled: { color: c.textMuted },
  skipBtn: { paddingVertical: 12 },
  skipText: { fontSize: 14, color: c.textSecondary, textDecorationLine: 'underline' },
});
