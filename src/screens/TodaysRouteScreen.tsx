import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useOrdersStore } from '../store/ordersStore';
import OfflineBanner from '../components/OfflineBanner';
import { StatusBadge } from '../components/Card';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, RouteStop } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function TodaysRouteScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const { stops, activeTrip } = useOrdersStore();
  const [view, setView] = useState<'list' | 'map'>('list');
  const mapRef = useRef<MapView>(null);

  const pendingStops = stops.filter(s => s.status === 'pending');
  const completedStops = stops.filter(s => s.status !== 'pending');

  useEffect(() => {
    if (view === 'map' && pendingStops.length > 0) {
      const first = pendingStops[0];
      mapRef.current?.animateToRegion({
        latitude: (first as RouteStop & { lat?: number }).lat ?? 28.6,
        longitude: (first as RouteStop & { lng?: number }).lng ?? 77.2,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }, 500);
    }
  }, [view]);

  const routeCoords = stops.map(s => ({
    latitude: (s as RouteStop & { lat?: number }).lat ?? 0,
    longitude: (s as RouteStop & { lng?: number }).lng ?? 0,
  }));

  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>Today's Route</Text>
          <Text style={styles.subtitle}>
            {completedStops.length}/{stops.length} stops completed
          </Text>
        </View>
        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, view === 'list' && styles.toggleActive]}
            onPress={() => setView('list')}
          >
            <Text style={[styles.toggleText, view === 'list' && styles.toggleTextActive]}>List</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, view === 'map' && styles.toggleActive]}
            onPress={() => setView('map')}
          >
            <Text style={[styles.toggleText, view === 'map' && styles.toggleTextActive]}>Map</Text>
          </TouchableOpacity>
        </View>
      </View>

      {view === 'map' ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          customMapStyle={darkMapStyle}
          showsUserLocation
          showsMyLocationButton
        >
          {stops.map((stop, index) => (
            <Marker
              key={stop.id}
              coordinate={{
                latitude: (stop as RouteStop & { lat?: number }).lat ?? 0,
                longitude: (stop as RouteStop & { lng?: number }).lng ?? 0,
              }}
              title={`Stop ${stop.sequence_number}`}
              description={(stop as RouteStop & { address?: string }).address ?? ''}
              pinColor={stop.status === 'delivered' ? colors.success : colors.primary}
            />
          ))}
          {routeCoords.length > 1 && (
            <Polyline
              coordinates={routeCoords}
              strokeColor={colors.primary}
              strokeWidth={3}
              lineDashPattern={[10, 5]}
            />
          )}
        </MapView>
      ) : (
        <FlatList
          data={stops}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={[styles.stopCard, item.status === 'delivered' && styles.stopCardDone]}
              onPress={() => navigation.navigate('OrderDetails', { orderId: item.order_id })}
              activeOpacity={0.8}
            >
              <View style={[styles.stopNum, item.status === 'delivered' && styles.stopNumDone]}>
                <Text style={[styles.stopNumText, item.status === 'delivered' && styles.stopNumTextDone]}>
                  {item.status === 'delivered' ? '✓' : item.sequence_number}
                </Text>
              </View>
              <View style={styles.stopInfo}>
                <Text style={styles.stopName} numberOfLines={1}>
                  {(item as RouteStop & { customer_name?: string }).customer_name ?? `Stop ${item.sequence_number}`}
                </Text>
                <Text style={styles.stopAddress} numberOfLines={2}>
                  {(item as RouteStop & { address?: string }).address ?? '—'}
                </Text>
                {item.estimated_arrival && (
                  <Text style={styles.stopETA}>ETA {item.estimated_arrival}</Text>
                )}
              </View>
              <StatusBadge status={item.status} />
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
}

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1a2332' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8b949e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1117' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#21262d' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0d1117' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d2137' }] },
];

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  headerCenter: { flex: 1 },
  title: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  subtitle: { fontSize: 13, color: c.textSecondary },
  toggle: { flexDirection: 'row', backgroundColor: c.surfaceElevated, borderRadius: 8, padding: 2 },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6 },
  toggleActive: { backgroundColor: c.primary },
  toggleText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  toggleTextActive: { color: c.textInverse },
  map: { flex: 1 },
  list: { paddingHorizontal: 16, paddingVertical: 8, paddingBottom: 32 },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: c.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: c.border,
    gap: 12,
  },
  stopCardDone: { opacity: 0.6 },
  stopNum: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: c.primary,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  stopNumDone: { backgroundColor: c.success },
  stopNumText: { fontSize: 14, fontWeight: '800', color: c.textInverse },
  stopNumTextDone: { color: c.white },
  stopInfo: { flex: 1 },
  stopName: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
  stopAddress: { fontSize: 13, color: c.textSecondary, marginTop: 2, lineHeight: 18 },
  stopETA: { fontSize: 12, color: c.primary, marginTop: 4, fontWeight: '600' },
  separator: { height: 8 },
});
