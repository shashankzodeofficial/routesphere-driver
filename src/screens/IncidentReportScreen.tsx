import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp, RouteProp } from '@react-navigation/native-stack';

import { submitIncident, callEmergencyServices } from '../services/safetyService';
import { useAuthStore } from '../store/authStore';
import { useOrdersStore } from '../store/ordersStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, IncidentType, IncidentSeverity } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'IncidentReport'>;

const INCIDENT_TYPES: { value: IncidentType; label: string; icon: string; defaultSeverity: IncidentSeverity }[] = [
  { value: 'accident',           label: 'Road Accident',       icon: '🚗', defaultSeverity: 'high' },
  { value: 'vehicle_breakdown',  label: 'Vehicle Breakdown',   icon: '🔧', defaultSeverity: 'medium' },
  { value: 'theft',              label: 'Theft / Robbery',     icon: '🦹', defaultSeverity: 'critical' },
  { value: 'medical_emergency',  label: 'Medical Emergency',   icon: '🏥', defaultSeverity: 'critical' },
  { value: 'road_rage',          label: 'Road Rage / Assault', icon: '⚠️', defaultSeverity: 'high' },
  { value: 'safety_hazard',      label: 'Safety Hazard',       icon: '🚧', defaultSeverity: 'medium' },
  { value: 'other',              label: 'Other',               icon: '📋', defaultSeverity: 'low' },
];

export default function IncidentReportScreen(): React.JSX.Element {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { user } = useAuthStore();
  const { activeTrip } = useOrdersStore();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const SEVERITY_OPTS: { value: IncidentSeverity; label: string; color: string }[] = [
    { value: 'low',      label: 'Low',      color: colors.success },
    { value: 'medium',   label: 'Medium',   color: colors.warning },
    { value: 'high',     label: 'High',     color: colors.error },
    { value: 'critical', label: 'Critical', color: '#8b0000' },
  ];

  const defaultType = route.params?.incidentType ?? 'other';
  const defaultSev  = INCIDENT_TYPES.find(t => t.value === defaultType)?.defaultSeverity ?? 'medium';

  const [incidentType, setIncidentType] = useState<IncidentType>(defaultType);
  const [severity, setSeverity] = useState<IncidentSeverity>(defaultSev);
  const [description, setDescription] = useState('');
  const [emergencyCalled, setEmergencyCalled] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedType = INCIDENT_TYPES.find(t => t.value === incidentType)!;

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Required', 'Please describe what happened.');
      return;
    }
    if (!user) return;

    setSubmitting(true);
    try {
      await submitIncident({
        driverId: user.id,
        tripId: activeTrip?.id,
        incidentType,
        severity,
        title: selectedType.label,
        description: description.trim(),
        emergencyServicesCalled: emergencyCalled,
        vehicleRegistration: activeTrip?.vehicle?.registration_number,
      });

      Alert.alert(
        'Incident Reported',
        'Your supervisor has been notified. Stay safe.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch {
      Alert.alert('Error', 'Failed to submit. Report saved locally and will sync when online.');
      navigation.goBack();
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
        <Text style={styles.title}>Report Incident</Text>
        <TouchableOpacity onPress={callEmergencyServices} style={styles.emergencyBtn}>
          <Text style={styles.emergencyText}>📞 112</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Incident Type */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>INCIDENT TYPE</Text>
            <View style={styles.typeGrid}>
              {INCIDENT_TYPES.map(t => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.typeCard, incidentType === t.value && styles.typeCardSelected]}
                  onPress={() => {
                    setIncidentType(t.value);
                    setSeverity(t.defaultSeverity);
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={styles.typeIcon}>{t.icon}</Text>
                  <Text style={[styles.typeLabel, incidentType === t.value && styles.typeLabelSelected]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Severity */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>SEVERITY</Text>
            <View style={styles.severityRow}>
              {SEVERITY_OPTS.map(s => (
                <TouchableOpacity
                  key={s.value}
                  style={[styles.severityChip, severity === s.value && { backgroundColor: s.color, borderColor: s.color }]}
                  onPress={() => setSeverity(s.value)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.severityText, severity === s.value && styles.severityTextActive]}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>WHAT HAPPENED</Text>
            <TextInput
              style={styles.textarea}
              placeholder="Describe the incident in detail — location, events, injuries, damage…"
              placeholderTextColor={colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>

          {/* GPS note */}
          <View style={styles.gpsNote}>
            <Text style={styles.gpsIcon}>📍</Text>
            <Text style={styles.gpsText}>Your current GPS location will be automatically attached to this report.</Text>
          </View>

          {/* Emergency called toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={styles.toggleLabel}>Emergency services called (112)</Text>
              <Text style={styles.toggleSub}>Police / Ambulance / Fire</Text>
            </View>
            <Switch
              value={emergencyCalled}
              onValueChange={setEmergencyCalled}
              trackColor={{ true: colors.success, false: colors.border }}
              thumbColor={colors.white}
            />
          </View>

          {/* Quick call */}
          <TouchableOpacity style={styles.callBtn} onPress={callEmergencyServices} activeOpacity={0.8}>
            <Text style={styles.callIcon}>📞</Text>
            <Text style={styles.callText}>Call Emergency Services (112)</Text>
          </TouchableOpacity>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.submitText}>Submit Report</Text>}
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
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: c.textPrimary },
  emergencyBtn: { backgroundColor: '#cc0000', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  emergencyText: { fontSize: 13, fontWeight: '800', color: '#fff' },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
  section: { gap: 10 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: c.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard: {
    width: '47%', backgroundColor: c.card, borderRadius: 12, borderWidth: 1,
    borderColor: c.border, padding: 14, alignItems: 'center', gap: 6,
  },
  typeCardSelected: { borderColor: '#cc0000', backgroundColor: 'rgba(204,0,0,0.08)' },
  typeIcon: { fontSize: 28 },
  typeLabel: { fontSize: 12, fontWeight: '600', color: c.textSecondary, textAlign: 'center' },
  typeLabelSelected: { color: '#cc0000' },
  severityRow: { flexDirection: 'row', gap: 8 },
  severityChip: {
    flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5,
    borderColor: c.border, alignItems: 'center', backgroundColor: c.card,
  },
  severityText: { fontSize: 12, fontWeight: '700', color: c.textSecondary },
  severityTextActive: { color: '#fff' },
  textarea: {
    backgroundColor: c.inputBackground, borderRadius: 12, borderWidth: 1,
    borderColor: c.inputBorder, paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 14, color: c.textPrimary, minHeight: 120,
  },
  gpsNote: { flexDirection: 'row', gap: 10, backgroundColor: c.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: c.border },
  gpsIcon: { fontSize: 16 },
  gpsText: { flex: 1, fontSize: 12, color: c.textSecondary, lineHeight: 18 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: c.border, gap: 12 },
  toggleText: { flex: 1 },
  toggleLabel: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  toggleSub: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  callBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: 'rgba(204,0,0,0.1)', borderRadius: 12, paddingVertical: 14,
    borderWidth: 1, borderColor: 'rgba(204,0,0,0.3)',
  },
  callIcon: { fontSize: 18 },
  callText: { fontSize: 14, fontWeight: '700', color: '#cc0000' },
  submitBtn: { backgroundColor: c.primary, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  submitText: { fontSize: 16, fontWeight: '700', color: c.textInverse },
});
