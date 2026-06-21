import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { getRatings, getRiderRating, getEarnedBadges, BADGE_DEFINITIONS } from '../services/riderIntelligenceService';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { RatingEntry, RiderRating, RiderBadge } from '../types';

type Tab = 'ratings' | 'badges';

export default function RatingsScreen(): React.JSX.Element {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const { colors } = useTheme();
  const ratingStyles = useMemo(() => makeStyles(colors), [colors]);
  const [entries, setEntries] = useState<RatingEntry[]>([]);
  const [riderRating, setRiderRating] = useState<RiderRating | null>(null);
  const [badges, setBadges] = useState<RiderBadge[]>([]);
  const [tab, setTab] = useState<Tab>('ratings');
  const [loading, setLoading] = useState(true);

  const SOURCE_COLORS = { customer: colors.info, hub: colors.success, ops: colors.warning };
  const SOURCE_LABELS = { customer: 'Customer', hub: 'Hub', ops: 'Operations' };

  useEffect(() => {
    if (!user) return;
    Promise.all([getRatings(user.id), getRiderRating(user.id), getEarnedBadges(user.id)]).then(([e, r, b]) => {
      setEntries(e);
      setRiderRating(r);
      setBadges(b);
      setLoading(false);
    });
  }, [user]);

  const renderRating = ({ item }: { item: RatingEntry }) => (
    <View style={ratingStyles.ratingCard}>
      <View style={ratingStyles.ratingTop}>
        <View style={[ratingStyles.sourceBadge, { backgroundColor: SOURCE_COLORS[item.source] + '22' }]}>
          <Text style={[ratingStyles.sourceText, { color: SOURCE_COLORS[item.source] }]}>{SOURCE_LABELS[item.source]}</Text>
        </View>
        <View style={ratingStyles.stars}>
          {[1, 2, 3, 4, 5].map(s => (
            <Text key={s} style={[ratingStyles.star, { color: s <= item.stars ? '#F5A623' : colors.border }]}>★</Text>
          ))}
        </View>
        <Text style={ratingStyles.ratingDate}>
          {new Date(item.created_at).toLocaleDateString('default', { day: 'numeric', month: 'short' })}
        </Text>
      </View>
      {item.comment && <Text style={ratingStyles.comment}>"{item.comment}"</Text>}
      {item.is_anomaly && <Text style={ratingStyles.anomaly}>⚠ Flagged as anomaly</Text>}
    </View>
  );

  const earnedSet = new Set(badges.map(b => b.badge_id));

  return (
    <SafeAreaView style={ratingStyles.safe}>
      <View style={ratingStyles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={ratingStyles.back}>
          <Text style={ratingStyles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={ratingStyles.title}>Ratings & Badges</Text>
      </View>

      {/* Overall score */}
      {riderRating && (
        <View style={ratingStyles.overallCard}>
          <View style={ratingStyles.overallLeft}>
            <Text style={ratingStyles.overallScore}>{riderRating.overall.toFixed(1)}</Text>
            <View style={ratingStyles.overallStars}>
              {[1, 2, 3, 4, 5].map(s => (
                <Text key={s} style={[ratingStyles.overallStar, { color: s <= Math.round(riderRating.overall) ? '#F5A623' : colors.border }]}>★</Text>
              ))}
            </View>
            <Text style={ratingStyles.overallCount}>{riderRating.total_ratings} ratings</Text>
          </View>
          <View style={ratingStyles.overallRight}>
            {[5, 4, 3, 2, 1].map(s => {
              const dist = riderRating.distribution.find(d => d.stars === s);
              const pct = riderRating.total_ratings > 0 ? ((dist?.count ?? 0) / riderRating.total_ratings) * 100 : 0;
              return (
                <View key={s} style={ratingStyles.distRow}>
                  <Text style={ratingStyles.distStar}>{s}★</Text>
                  <View style={ratingStyles.distBarTrack}>
                    <View style={[ratingStyles.distBarFill, { width: `${pct}%` as unknown as number }]} />
                  </View>
                  <Text style={ratingStyles.distCount}>{dist?.count ?? 0}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Tabs */}
      <View style={ratingStyles.tabs}>
        {(['ratings', 'badges'] as Tab[]).map(t => (
          <TouchableOpacity key={t} style={[ratingStyles.tab, tab === t && ratingStyles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[ratingStyles.tabText, tab === t && ratingStyles.tabTextActive]}>
              {t === 'ratings' ? `Reviews (${entries.length})` : `Badges (${badges.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView style={ratingStyles.scroll} showsVerticalScrollIndicator={false}>
          {tab === 'ratings' && (
            <FlatList
              data={entries}
              keyExtractor={i => i.id}
              renderItem={renderRating}
              scrollEnabled={false}
              contentContainerStyle={{ padding: 16, gap: 10 }}
            />
          )}

          {tab === 'badges' && (
            <View style={ratingStyles.badgesGrid}>
              {BADGE_DEFINITIONS.map(def => {
                const earned = earnedSet.has(def.id);
                const earnedBadge = badges.find(b => b.badge_id === def.id);
                return (
                  <View key={def.id} style={[ratingStyles.badgeCard, !earned && ratingStyles.badgeCardLocked]}>
                    <Text style={[ratingStyles.badgeEmoji, !earned && { opacity: 0.35 }]}>{def.icon}</Text>
                    <Text style={[ratingStyles.badgeName, !earned && ratingStyles.badgeNameLocked]}>{def.name}</Text>
                    <Text style={ratingStyles.badgeDesc}>{def.description}</Text>
                    {earned && earnedBadge && (
                      <Text style={ratingStyles.earnedDate}>
                        {new Date(earnedBadge.earned_at).toLocaleDateString('default', { day: 'numeric', month: 'short', year: '2-digit' })}
                      </Text>
                    )}
                    {!earned && <Text style={ratingStyles.lockedText}>🔒 Not earned</Text>}
                  </View>
                );
              })}
            </View>
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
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
  overallCard: { margin: 16, backgroundColor: c.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border, flexDirection: 'row', gap: 16, alignItems: 'center' },
  overallLeft: { alignItems: 'center', gap: 4, minWidth: 80 },
  overallScore: { fontSize: 48, fontWeight: '900', color: c.primary },
  overallStars: { flexDirection: 'row' },
  overallStar: { fontSize: 18 },
  star: { fontSize: 14 },
  overallCount: { fontSize: 11, color: c.textMuted },
  overallRight: { flex: 1, gap: 5 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  distStar: { fontSize: 11, color: c.textSecondary, width: 22 },
  distBarTrack: { flex: 1, height: 8, backgroundColor: c.surfaceElevated, borderRadius: 4, overflow: 'hidden' },
  distBarFill: { height: 8, backgroundColor: '#F5A623', borderRadius: 4 },
  distCount: { fontSize: 11, color: c.textMuted, width: 18, textAlign: 'right' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: c.surfaceElevated, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: c.card },
  tabText: { fontSize: 13, fontWeight: '600', color: c.textMuted },
  tabTextActive: { color: c.textPrimary },
  ratingCard: { backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: c.border, gap: 6 },
  ratingTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sourceBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  sourceText: { fontSize: 10, fontWeight: '700' },
  stars: { flexDirection: 'row', flex: 1, gap: 1 },
  ratingDate: { fontSize: 11, color: c.textMuted },
  comment: { fontSize: 13, color: c.textSecondary, fontStyle: 'italic' },
  anomaly: { fontSize: 11, color: c.warning },
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 10 },
  badgeCard: { width: '47%', backgroundColor: c.card, borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: c.primary + '40', alignItems: 'center', gap: 4 },
  badgeCardLocked: { borderColor: c.border, backgroundColor: c.surfaceElevated },
  badgeEmoji: { fontSize: 32 },
  badgeName: { fontSize: 13, fontWeight: '800', color: c.textPrimary, textAlign: 'center' },
  badgeNameLocked: { color: c.textMuted },
  badgeDesc: { fontSize: 10, color: c.textMuted, textAlign: 'center' },
  earnedDate: { fontSize: 10, color: c.success, fontWeight: '600', marginTop: 2 },
  lockedText: { fontSize: 10, color: c.textMuted, marginTop: 2 },
});
