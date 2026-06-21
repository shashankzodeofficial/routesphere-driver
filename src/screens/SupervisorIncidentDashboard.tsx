import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { getAllIncidents } from '../services/safetyService';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { SafetyIncident, IncidentType, IncidentSeverity, IncidentStatus } from '../types';

const TYPE_ICON: Record<IncidentType, string> = {
  sos:               '🚨',
  accident:          '🚗',
  vehicle_breakdown: '🔧',
  theft:             '🦹',
  medical_emergency: '🏥',
  road_rage:         '⚠️',
  safety_hazard:     '🚧',
  other:             '📋',
};

export default function SupervisorIncidentDashboard(): React.JSX.Element {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const SEV_COLOR: Record<IncidentSeverity, string> = {
    low:      colors.success,
    medium:   colors.warning,
    high:     colors.error,
    critical: '#8b0000',
  };

  const STATUS_COLOR: Record<IncidentStatus, string> = {
    reported:     colors.error,
    acknowledged: colors.warning,
    responding:   colors.primary,
    resolved:     colors.success,
    closed:       colors.textMuted,
  };

  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<IncidentStatus | 'all'>('all');

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const data = await getAllIncidents();
    // Sort: critical first, then by reported_at desc
    data.sort((a, b) => {
      const sevOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (sevOrder[a.severity] !== sevOrder[b.severity]) return sevOrder[a.severity] - sevOrder[b.severity];
      return new Date(b.reported_at).getTime() - new Date(a.reported_at).getTime();
    });
    setIncidents(data);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = filter === 'all' ? incidents : incidents.filter(i => i.status === filter);

  const criticalCount = incidents.filter(i => i.severity === 'critical' && i.status === 'reported').length;
  const openCount     = incidents.filter(i => i.status === 'reported').length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Incident Dashboard</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
      >
        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { borderColor: '#8b0000' }]}>
            <Text style={[styles.summaryNum, { color: '#8b0000' }]}>{criticalCount}</Text>
            <Text style={styles.summaryLabel}>Critical</Text>
          </View>
          <View style={[styles.summaryCard, { borderColor: colors.error }]}>
            <Text style={[styles.summaryNum, { color: colors.error }]}>{openCount}</Text>
            <Text style={styles.summaryLabel}>Open</Text>
          </View>
          <View style={[styles.summaryCard, { borderColor: colors.primary }]}>
            <Text style={[styles.summaryNum, { color: colors.primary }]}>{incidents.length}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
        </View>

        {/* Filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
          {(['all', 'reported', 'acknowledged', 'responding', 'resolved'] as const).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
              activeOpacity={0.75}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* List */}
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyTitle}>No incidents</Text>
            <Text style={styles.emptySub}>
              {filter === 'all' ? 'No incidents have been reported.' : `No ${filter} incidents.`}
            </Text>
          </View>
        ) : (
          filtered.map(incident => (
            <View key={incident.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardIcon}>{TYPE_ICON[incident.incident_type]}</Text>
                <View style={styles.cardTitleBlock}>
                  <Text style={styles.cardTitle}>{incident.title}</Text>
                  <Text style={styles.cardTime}>
                    {new Date(incident.reported_at).toLocaleString('en-IN', {
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </Text>
                </View>
                <View style={styles.badges}>
                  <View style={[styles.sevBadge, { backgroundColor: SEV_COLOR[incident.severity] + '22', borderColor: SEV_COLOR[incident.severity] }]}>
                    <Text style={[styles.sevText, { color: SEV_COLOR[incident.severity] }]}>
                      {incident.severity.toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[incident.status] + '22', borderColor: STATUS_COLOR[incident.status] }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLOR[incident.status] }]}>
                      {incident.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.cardDesc} numberOfLines={2}>{incident.description}</Text>

              <View style={styles.cardFooter}>
                {incident.lat && <Text style={styles.cardGPS}>📍 {incident.lat.toFixed(4)}, {incident.lng?.toFixed(4)}</Text>}
                {incident.emergency_services_called && <Text style={styles.cardEmergency}>🚑 Emergency services called</Text>}
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: { flex: 1, backgroundColor: c.card, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1.5 },
  summaryNum: { fontSize: 28, fontWeight: '900' },
  summaryLabel: { fontSize: 11, fontWeight: '600', color: c.textSecondary, marginTop: 2 },
  filterScroll: { flexGrow: 0 },
  filterRow: { gap: 8, paddingRight: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
  filterChipActive: { backgroundColor: c.primary, borderColor: c.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  filterTextActive: { color: c.textInverse },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.textPrimary },
  emptySub: { fontSize: 13, color: c.textSecondary, textAlign: 'center', paddingHorizontal: 24 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardIcon: { fontSize: 24, marginTop: 2 },
  cardTitleBlock: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  cardTime: { fontSize: 11, color: c.textMuted, marginTop: 2 },
  badges: { gap: 4, alignItems: 'flex-end' },
  sevBadge: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2 },
  sevText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  statusBadge: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2 },
  statusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  cardDesc: { fontSize: 13, color: c.textSecondary, lineHeight: 18 },
  cardFooter: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  cardGPS: { fontSize: 11, color: c.textMuted },
  cardEmergency: { fontSize: 11, color: c.error },
});
