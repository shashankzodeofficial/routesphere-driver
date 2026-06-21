import { useEffect, useRef } from 'react';
import { demoEngine } from '../data/demoEngine';
import { useDemoStore } from '../store/demoStore';
import { useOrdersStore } from '../store/ordersStore';
import { useAuthStore } from '../store/authStore';
import { DEMO_USER } from '../data/mobileDemo';

const TICK_MS = 3 * 60 * 1000; // advance activity every 3 minutes
const ASSIGN_CHANCE = 0.35;     // 35% chance each tick also shows a new assignment event

export function useDemoEngine(): void {
  const isDemoMode = useDemoStore((s) => s.isDemoMode);
  const { setMetrics, setActivityFeed, prependActivity } = useDemoStore.getState();
  const { loadDemoData } = useOrdersStore.getState();
  const { setUser, setTokens } = useAuthStore.getState();

  const initialised = useRef(false);

  // ── Bootstrap demo session ──────────────────────────────────────────────────
  useEffect(() => {
    if (!isDemoMode) {
      initialised.current = false;
      return;
    }
    if (initialised.current) return;
    initialised.current = true;

    // 1. Set demo user so the app thinks we're logged in
    setUser(DEMO_USER);
    setTokens('demo-access-token', 'demo-refresh-token');

    // 2. Generate today's full order set
    const orders = demoEngine.generateOrders(35);
    const trip = demoEngine.generateTrip(orders);
    const stops = demoEngine.generateRouteStops(trip, orders);

    // 3. Push into existing stores (no DB, no API)
    loadDemoData(orders, stops, trip);

    // 4. Seed metrics + activity feed
    setMetrics(demoEngine.computeMetrics(orders, trip));
    setActivityFeed(demoEngine.generateInitialFeed(orders));
  }, [isDemoMode]);

  // ── Periodic ticker ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isDemoMode) return;

    const interval = setInterval(() => {
      // Get the current live order array from the store
      const currentOrders = useOrdersStore.getState().orders;
      const currentTrip = useOrdersStore.getState().activeTrip;

      // Advance one order status
      const { orders: nextOrders, event } = demoEngine.tickOrders([...currentOrders]);

      // Update stops to stay in sync
      const nextStops = demoEngine.generateRouteStops(
        currentTrip ?? demoEngine.generateTrip(nextOrders),
        nextOrders,
      );

      loadDemoData(nextOrders, nextStops, currentTrip ?? demoEngine.generateTrip(nextOrders));
      setMetrics(demoEngine.computeMetrics(nextOrders));

      if (event) prependActivity(event);

      // Occasionally show a new assignment event
      if (Math.random() < ASSIGN_CHANCE) {
        prependActivity(demoEngine.generateAssignmentEvent());
      }
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [isDemoMode]);
}
