import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useOrdersStore } from '../store/ordersStore';
import OfflineBanner from '../components/OfflineBanner';
import { StatusBadge } from '../components/Card';
import { useTheme } from '../context/ThemeContext';
import type { ThemeColors } from '../constants/colors';
import type { MainStackParamList, Order } from '../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

const STATUS_FILTERS = ['all', 'out_for_delivery', 'delivered', 'exception', 'attempted'];

export default function AssignedOrdersScreen(): React.JSX.Element {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const { orders } = useOrdersStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const matchesFilter = filter === 'all' || o.status === filter;
      const q = search.toLowerCase();
      const matchesSearch = !q || o.tracking_number.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.address_line1.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [orders, filter, search]);

  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <SafeAreaView style={styles.safe}>
      <OfflineBanner />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Orders ({orders.length})</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by tracking #, name, address..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {STATUS_FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'All' : f === 'out_for_delivery' ? 'On Route' : f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState search={search} styles={styles} />}
        renderItem={({ item }) => <OrderRow order={item} onPress={() => navigation.navigate('OrderDetails', { orderId: item.id })} styles={styles} />}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </SafeAreaView>
  );
}

function OrderRow({ order, onPress, styles }: { order: Order; onPress: () => void; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <TouchableOpacity style={styles.orderCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.orderTop}>
        <Text style={styles.trackingNum}>{order.tracking_number}</Text>
        <StatusBadge status={order.status} />
      </View>
      <Text style={styles.customerName}>{order.customer.name}</Text>
      <Text style={styles.address} numberOfLines={1}>{order.customer.address_line1}, {order.customer.city}</Text>
      <View style={styles.orderMeta}>
        <Text style={styles.metaItem}>{order.payment_type === 'cod' ? `COD ₹${order.cod_amount}` : 'Prepaid'}</Text>
        {order.weight_kg && <Text style={styles.metaDot}>·</Text>}
        {order.weight_kg && <Text style={styles.metaItem}>{order.weight_kg} kg</Text>}
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaItem}>Attempt {order.attempt_count + 1}/{order.max_attempts}</Text>
      </View>
    </TouchableOpacity>
  );
}

function EmptyState({ search, styles }: { search: string; styles: ReturnType<typeof makeStyles> }): React.JSX.Element {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>☰</Text>
      <Text style={styles.emptyTitle}>{search ? 'No results found' : 'No orders assigned'}</Text>
      <Text style={styles.emptyBody}>{search ? `No orders match "${search}"` : 'Check back after your route is assigned'}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  back: { padding: 8 },
  backText: { fontSize: 20, color: c.textPrimary },
  title: { fontSize: 20, fontWeight: '800', color: c.textPrimary },
  searchRow: { paddingHorizontal: 16, paddingBottom: 10 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: c.surfaceElevated, borderRadius: 10, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 12, paddingVertical: 10, gap: 8,
  },
  searchIcon: { fontSize: 16, color: c.textSecondary },
  searchInput: { flex: 1, fontSize: 15, color: c.textPrimary, padding: 0 },
  clearSearch: { fontSize: 14, color: c.textSecondary },
  filters: { flexDirection: 'row', paddingHorizontal: 12, gap: 6, marginBottom: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: c.surfaceElevated, borderWidth: 1, borderColor: c.border,
  },
  filterChipActive: { backgroundColor: c.primary, borderColor: c.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
  filterTextActive: { color: c.textInverse },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  orderCard: {
    backgroundColor: c.card, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    padding: 14, gap: 4,
  },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  trackingNum: { fontSize: 12, fontWeight: '700', color: c.primary, letterSpacing: 0.5, fontFamily: 'monospace' },
  customerName: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
  address: { fontSize: 13, color: c.textSecondary },
  orderMeta: { flexDirection: 'row', gap: 6, marginTop: 4 },
  metaItem: { fontSize: 12, color: c.textSecondary },
  metaDot: { fontSize: 12, color: c.textMuted },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  emptyBody: { fontSize: 14, color: c.textSecondary, textAlign: 'center' },
});
