import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, Alert, Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { triggerSOS, cancelSOS, callEmergencyServices, callEmergencyContact } from '../services/safetyService';
import { useAuthStore } from '../store/authStore';
import { useOrdersStore } from '../store/ordersStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const COUNTDOWN_SECONDS = 5;

export default function SOSScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { activeTrip } = useOrdersStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [phase, setPhase] = useState<'countdown' | 'active' | 'cancelled'>('countdown');
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [sosId, setSosId] = useState<string | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulse animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 600, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Countdown then fire
  useEffect(() => {
    if (phase !== 'countdown') return;

    Vibration.vibrate([0, 300, 200, 300]);

    timerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          fireSOSAlert();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  const fireSOSAlert = async () => {
    if (!user) return;
    setPhase('active');
    Vibration.vibrate([0, 500, 200, 500, 200, 500]);

    const alert = await triggerSOS({
      driverId: user.id,
      driverName: `${user.first_name} ${user.last_name}`,
      driverPhone: user.phone,
      tripId: activeTrip?.id,
    });
    setSosId(alert.id);
  };

  const handleCancel = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (sosId) cancelSOS(sosId);
    setPhase('cancelled');
    Vibration.cancel();
    setTimeout(() => navigation.goBack(), 1200);
  };

  const handleCallEmergency = () => callEmergencyServices();

  const handleReportIncident = () => {
    navigation.replace('IncidentReport', { incidentType: 'accident' });
  };

  if (phase === 'cancelled') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.cancelledCenter}>
          <Text style={styles.cancelledIcon}>✓</Text>
          <Text style={styles.cancelledTitle}>SOS Cancelled</Text>
          <Text style={styles.cancelledSub}>No alert was sent.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, styles.safeRed]}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {phase === 'countdown' ? '🚨 SOS – Sending in…' : '🚨 SOS ACTIVE'}
          </Text>
          <Text style={styles.headerSub}>
            {phase === 'countdown'
              ? 'Tap Cancel to stop'
              : 'Alert sent to supervisor & emergency contacts'}
          </Text>
        </View>

        {/* Pulsing circle */}
        <View style={styles.pulseContainer}>
          <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }] }]} />
          <View style={styles.sosCircle}>
            {phase === 'countdown'
              ? <Text style={styles.countdownNum}>{countdown}</Text>
              : <Text style={styles.sosActiveText}>SOS{'\n'}SENT</Text>}
          </View>
        </View>

        {/* Action buttons */}
        {phase === 'countdown' ? (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} activeOpacity={0.8}>
            <Text style={styles.cancelText}>CANCEL SOS</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.activeActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={handleCallEmergency} activeOpacity={0.8}>
              <Text style={styles.actionIcon}>📞</Text>
              <Text style={styles.actionLabel}>Call 112</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={handleReportIncident} activeOpacity={0.8}>
              <Text style={styles.actionIcon}>📋</Text>
              <Text style={styles.actionLabel}>File Report</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.cancelBtnSmall]} onPress={handleCancel} activeOpacity={0.8}>
              <Text style={styles.actionIcon}>✕</Text>
              <Text style={styles.actionLabel}>Cancel Alert</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>📍 Your GPS location is being shared with your supervisor in real time.</Text>
        </View>

      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  safeRed: { backgroundColor: '#1a0000' },
  container: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 32, paddingHorizontal: 24 },
  header: { alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#ff4444', letterSpacing: 0.5 },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  pulseContainer: { alignItems: 'center', justifyContent: 'center', width: 240, height: 240 },
  pulseRing: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    borderWidth: 3, borderColor: 'rgba(255,68,68,0.4)', backgroundColor: 'rgba(255,68,68,0.1)',
  },
  sosCircle: {
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: '#cc0000', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#ff0000', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20,
  },
  countdownNum: { fontSize: 72, fontWeight: '900', color: '#fff' },
  sosActiveText: { fontSize: 28, fontWeight: '900', color: '#fff', textAlign: 'center', lineHeight: 34 },
  cancelBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 16, paddingVertical: 18, paddingHorizontal: 48,
  },
  cancelText: { fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  activeActions: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)', paddingVertical: 16, alignItems: 'center', gap: 6,
  },
  cancelBtnSmall: { borderColor: 'rgba(255,68,68,0.5)', backgroundColor: 'rgba(255,68,68,0.15)' },
  actionIcon: { fontSize: 24 },
  actionLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  infoBox: {
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  infoText: { fontSize: 12, color: 'rgba(255,255,255,0.65)', textAlign: 'center', lineHeight: 18 },
  cancelledCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  cancelledIcon: { fontSize: 56, color: c.success },
  cancelledTitle: { fontSize: 22, fontWeight: '800', color: c.textPrimary },
  cancelledSub: { fontSize: 14, color: c.textSecondary },
});
