import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView,
  Platform, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';

import { useAuthStore } from '../store/authStore';
import { useDemoStore } from '../store/demoStore';
import Button from '../components/Button';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import { loginWithPIN, loginWithBiometric, storeTokens, isBiometricEnrolled, promptBiometric, getBiometryType } from '../services/authService';
import { DEMO_EMPLOYEE_ID, DEMO_PIN, DEMO_USER } from '../data/mobileDemo';

const APP_VERSION = '1.0.0';

export default function LoginScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const [employeeId, setEmployeeId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometryLabel, setBiometryLabel] = useState('Biometrics');
  const [deviceId, setDeviceId] = useState('');

  const { setUser, setTokens, setBiometricEnrolled, isBiometricEnrolled: storedBiometric } = useAuthStore();
  const { enableDemo } = useDemoStore();

  useEffect(() => {
    const init = async () => {
      const id = await DeviceInfo.getUniqueId();
      setDeviceId(id);
      const enrolled = await isBiometricEnrolled();
      setBiometricAvailable(enrolled);
      if (enrolled) {
        const label = await getBiometryType();
        if (label) setBiometryLabel(label);
      }
    };
    init();
  }, []);

  const handleDemoLogin = useCallback(() => {
    enableDemo();
    setUser(DEMO_USER);
    setTokens('demo-access-token', 'demo-refresh-token');
  }, [enableDemo, setUser, setTokens]);

  const handlePINLogin = useCallback(async () => {
    if (!employeeId.trim()) { Alert.alert('Missing', 'Enter your Employee ID'); return; }
    if (pin.length < 4) { Alert.alert('Missing', 'Enter your PIN (4–6 digits)'); return; }

    // Demo shortcut — bypass API for demo credentials
    if (employeeId.trim() === DEMO_EMPLOYEE_ID && pin === DEMO_PIN) {
      handleDemoLogin();
      return;
    }

    setLoading(true);
    try {
      const response = await loginWithPIN(employeeId.trim(), pin, deviceId, APP_VERSION);
      await storeTokens({ access_token: response.access_token, refresh_token: response.refresh_token });
      setTokens(response.access_token, response.refresh_token);
      setUser(response.user);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid credentials. Please try again.';
      Alert.alert('Login Failed', message);
    } finally {
      setLoading(false);
    }
  }, [employeeId, pin, deviceId, handleDemoLogin]);

  const handleBiometricLogin = useCallback(async () => {
    if (!employeeId.trim()) { Alert.alert('Missing', 'Enter your Employee ID first'); return; }

    const confirmed = await promptBiometric(`Login as ${employeeId}`);
    if (!confirmed) return;

    setLoading(true);
    try {
      const response = await loginWithBiometric(employeeId.trim(), deviceId, APP_VERSION);
      await storeTokens({ access_token: response.access_token, refresh_token: response.refresh_token });
      setTokens(response.access_token, response.refresh_token);
      setUser(response.user);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Biometric login failed.';
      Alert.alert('Login Failed', message);
    } finally {
      setLoading(false);
    }
  }, [employeeId, deviceId]);

  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Branding */}
          <View style={styles.brand}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>RS</Text>
            </View>
            <Text style={styles.appName}>RouteSphere</Text>
            <Text style={styles.tagline}>Driver App</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Sign in to your account</Text>

            <View style={styles.field}>
              <Text style={styles.label}>Employee ID</Text>
              <TextInput
                style={styles.input}
                value={employeeId}
                onChangeText={setEmployeeId}
                placeholder="e.g. EMP-12345"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>PIN</Text>
              <TextInput
                style={styles.input}
                value={pin}
                onChangeText={setPin}
                placeholder="4–6 digit PIN"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                secureTextEntry
                maxLength={6}
                returnKeyType="done"
                onSubmitEditing={handlePINLogin}
              />
            </View>

            <Button
              label="Sign In"
              onPress={handlePINLogin}
              loading={loading}
              style={styles.loginBtn}
            />

            {biometricAvailable && (
              <TouchableOpacity style={styles.biometricBtn} onPress={handleBiometricLogin} disabled={loading}>
                <Text style={styles.biometricIcon}>◉</Text>
                <Text style={styles.biometricText}>Use {biometryLabel}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Demo access */}
          <View style={styles.demoSection}>
            <View style={styles.demoDividerRow}>
              <View style={styles.demoDivider} />
              <Text style={styles.demoOrLabel}>or</Text>
              <View style={styles.demoDivider} />
            </View>
            <TouchableOpacity style={styles.demoBtn} onPress={handleDemoLogin} activeOpacity={0.8}>
              <Text style={styles.demoBtnIcon}>🧪</Text>
              <View>
                <Text style={styles.demoBtnTitle}>Try Demo</Text>
                <Text style={styles.demoBtnSub}>Sample data · No login required</Text>
              </View>
            </TouchableOpacity>
          </View>

          <Text style={styles.version}>v{APP_VERSION}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  brand: { alignItems: 'center', marginBottom: 48 },
  logoBox: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: c.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  logoText: { fontSize: 32, fontWeight: '800', color: c.textInverse },
  appName: { fontSize: 28, fontWeight: '800', color: c.textPrimary, letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: c.textSecondary, marginTop: 4 },
  form: {
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: c.border,
    gap: 16,
  },
  formTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginBottom: 4 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  input: {
    backgroundColor: c.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: c.textPrimary,
  },
  loginBtn: { marginTop: 8 },
  biometricBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    gap: 8,
  },
  biometricIcon: { fontSize: 20, color: c.primary },
  biometricText: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
  version: { textAlign: 'center', fontSize: 12, color: c.textMuted, marginTop: 32 },
  demoSection: { marginTop: 20, gap: 14 },
  demoDividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  demoDivider: { flex: 1, height: 1, backgroundColor: c.border },
  demoOrLabel: { fontSize: 12, color: c.textMuted },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: c.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.borderLight,
    borderStyle: 'dashed',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  demoBtnIcon: { fontSize: 28 },
  demoBtnTitle: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  demoBtnSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
});
