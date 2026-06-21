import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useDemoStore } from '../store/demoStore';
import type { ThemeColors } from '../constants/colors';

function timeAgo(ts: Date): string {
  const diff = (Date.now() - ts.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  return m > 0 ? `${h}h ${m}m ago` : `${h}h ago`;
}

export default function DemoActivityFeed(): React.JSX.Element | null {
  const { colors } = useTheme();
  const feed = useDemoStore((s) => s.activityFeed);
  const metrics = useDemoStore((s) => s.metrics);
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (feed.length === 0) return null;

  return (
    <View style={styles.container}>
      {/* ── Metrics row ── */}
      {metrics && (
        <View style={styles.metricsRow}>
          <Metric label="Delivered" value={String(metrics.ordersDelivered)} color={colors.success} styles={styles} />
          <View style={styles.metricDivider} />
          <Metric label="Attempted" value={String(metrics.ordersAttempted)} color={colors.warning} styles={styles} />
          <View style={styles.metricDivider} />
          <Metric label="Success" value={`${metrics.successRate}%`} color={colors.primary} styles={styles} />
          <View style={styles.metricDivider} />
          <Metric label="Distance" value={`${metrics.distanceKm} km`} color={colors.info} styles={styles} />
        </View>
      )}

      {/* ── Earnings row ── */}
      {metrics && (
        <View style={styles.earningsRow}>
          <View style={styles.earningItem}>
            <Text style={styles.earningLabel}>Today's Earnings</Text>
            <Text style={[styles.earningValue, { color: colors.success }]}>
              ₹{metrics.earningsToday.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.earningItem}>
            <Text style={styles.earningLabel}>COD Collected</Text>
            <Text style={[styles.earningValue, { color: colors.primary }]}>
              ₹{metrics.codCollected.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.earningItem}>
            <Text style={styles.earningLabel}>Remaining</Text>
            <Text style={[styles.earningValue, { color: colors.info }]}>
              {metrics.ordersRemaining} orders
            </Text>
          </View>
        </View>
      )}

      {/* ── Activity feed ── */}
      <Text style={styles.feedHeader}>Live Activity</Text>
      {feed.slice(0, 8).map((evt) => (
        <View key={evt.id} style={styles.eventRow}>
          <Text style={styles.eventIcon}>{evt.icon}</Text>
          <View style={styles.eventBody}>
            <Text style={styles.eventMsg} numberOfLines={1}>{evt.message}</Text>
            <Text style={styles.eventMeta} numberOfLines={1}>
              {evt.customerName} · {timeAgo(new Date(evt.timestamp))}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Metric({ label, value, color, styles }: { label: string; value: string; color: string; styles: ReturnType<typeof makeStyles> }) {
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: c.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
    marginBottom: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  metric: { flex: 1, alignItems: 'center', gap: 2 },
  metricValue: { fontSize: 20, fontWeight: '800' },
  metricLabel: { fontSize: 10, color: c.textSecondary, textAlign: 'center' },
  metricDivider: { width: 1, backgroundColor: c.border, marginVertical: 4 },

  earningsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    gap: 0,
  },
  earningItem: { flex: 1, alignItems: 'center', gap: 2 },
  earningLabel: { fontSize: 10, color: c.textSecondary },
  earningValue: { fontSize: 15, fontWeight: '700' },

  feedHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: c.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  eventIcon: { fontSize: 18, width: 24, textAlign: 'center' },
  eventBody: { flex: 1 },
  eventMsg: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  eventMeta: { fontSize: 11, color: c.textSecondary, marginTop: 1 },
});
