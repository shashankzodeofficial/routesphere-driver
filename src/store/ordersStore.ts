import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Order, RouteStop, Trip } from '../types';
import { getOrders, getRouteStops, getActiveTrip, upsertOrder, upsertTrip, updateOrderStatus, updateStopStatus } from '../database/db';
import { apiGet } from '../services/apiClient';
import { ENDPOINTS } from '../constants/api';

interface OrdersState {
  orders: Order[];
  stops: RouteStop[];
  activeTrip: Trip | null;
  isLoading: boolean;
  lastSynced: string | null;
  error: string | null;
  // Actions
  loadFromDB: () => void;
  fetchFromAPI: () => Promise<void>;
  loadDemoData: (orders: Order[], stops: RouteStop[], trip: Trip) => void;
  updateOrder: (id: string, status: string) => void;
  updateStop: (orderId: string, status: string) => void;
  setActiveTrip: (trip: Trip | null) => void;
  setError: (error: string | null) => void;
}

export const useOrdersStore = create<OrdersState>()(
  immer((set, get) => ({
    orders: [],
    stops: [],
    activeTrip: null,
    isLoading: false,
    lastSynced: null,
    error: null,

    loadFromDB: () => {
      const trip = getActiveTrip();
      const orders = getOrders();
      const stops = trip ? getRouteStops(trip.id) : [];
      set(state => {
        state.orders = orders;
        state.stops = stops as RouteStop[];
        state.activeTrip = trip;
      });
    },

    fetchFromAPI: async () => {
      set(state => { state.isLoading = true; state.error = null; });
      try {
        // Fetch active trip
        const trips = await apiGet<Trip[]>(ENDPOINTS.TRIPS, { status: 'started,assigned' });
        const activeTrip = trips?.[0] ?? null;

        if (activeTrip) {
          upsertTrip(activeTrip);

          // Fetch stops for active trip
          const stops = await apiGet<RouteStop[]>(ENDPOINTS.TRIP_STOPS(activeTrip.id));

          // Fetch full order details for each stop
          const orderIds = stops.map(s => s.order_id);
          const orderFetches = orderIds.map(id => apiGet<Order>(ENDPOINTS.ORDER_BY_ID(id)));
          const orders = await Promise.allSettled(orderFetches);

          orders.forEach(result => {
            if (result.status === 'fulfilled') {
              upsertOrder(result.value);
            }
          });

          set(state => {
            state.activeTrip = activeTrip;
            state.stops = stops;
            state.orders = orders
              .filter((r): r is PromiseFulfilledResult<Order> => r.status === 'fulfilled')
              .map(r => r.value);
            state.lastSynced = new Date().toISOString();
          });
        } else {
          set(state => { state.activeTrip = null; state.stops = []; state.orders = []; });
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to sync orders';
        set(state => { state.error = message; });
        // Fall back to local DB
        get().loadFromDB();
      } finally {
        set(state => { state.isLoading = false; });
      }
    },

    loadDemoData: (orders: Order[], stops: RouteStop[], trip: Trip) => {
      set(state => {
        state.orders = orders;
        state.stops = stops;
        state.activeTrip = trip;
        state.isLoading = false;
        state.error = null;
        state.lastSynced = new Date().toISOString();
      });
    },

    updateOrder: (id: string, status: string) => {
      updateOrderStatus(id, status);
      set(state => {
        const order = state.orders.find(o => o.id === id);
        if (order) order.status = status as Order['status'];
      });
    },

    updateStop: (orderId: string, status: string) => {
      updateStopStatus(orderId, status);
      set(state => {
        const stop = state.stops.find(s => s.order_id === orderId);
        if (stop) stop.status = status as RouteStop['status'];
        if (state.activeTrip) {
          state.activeTrip.stops_completed = state.stops.filter(s => s.status === 'delivered').length;
        }
      });
    },

    setActiveTrip: (trip: Trip | null) => {
      set(state => { state.activeTrip = trip; });
    },

    setError: (error: string | null) => {
      set(state => { state.error = error; });
    },
  })),
);
