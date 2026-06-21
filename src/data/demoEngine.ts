/**
 * DemoEngine — generates realistic daily delivery data for demo/testing.
 * Completely isolated from business logic: replace by swapping store calls in useDemoEngine.
 */

import type { Order, OrderStatus, Trip, RouteStop, StopStatus } from '../types';

// ─── Public types ─────────────────────────────────────────────────────────────

export interface DemoMetrics {
  ordersAssigned: number;
  ordersDelivered: number;
  ordersAttempted: number;
  ordersFailed: number;
  ordersRemaining: number;
  successRate: number;
  distanceKm: number;
  earningsToday: number;
  codCollected: number;
  lastUpdated: string;
}

export interface ActivityEvent {
  id: string;
  type: 'assigned' | 'delivered' | 'attempted' | 'failed' | 'picked_up' | 'cod_collected';
  icon: string;
  message: string;
  customerName: string;
  timestamp: Date;
}

// ─── Customer & product pools ─────────────────────────────────────────────────

const CUSTOMERS: Array<{ name: string; phone: string; addr: string; city: string; pin: string; lat: number; lng: number }> = [
  { name: 'Priya Mehta',      phone: '+91 98001 11001', addr: '14, Lajpat Nagar III',        city: 'New Delhi',  pin: '110024', lat: 28.5677, lng: 77.2362 },
  { name: 'Rahul Gupta',      phone: '+91 98001 11002', addr: 'B-204, DLF Phase 2',          city: 'Gurugram',   pin: '122002', lat: 28.4963, lng: 77.0917 },
  { name: 'Sunita Verma',     phone: '+91 98001 11003', addr: '7, Vasant Kunj Sector C',     city: 'New Delhi',  pin: '110070', lat: 28.5243, lng: 77.1579 },
  { name: 'Amit Singh',       phone: '+91 98001 11004', addr: '33, Rohini Sector 11',        city: 'New Delhi',  pin: '110085', lat: 28.7189, lng: 77.1017 },
  { name: 'Kavya Reddy',      phone: '+91 98001 11005', addr: 'C-12, Saket South End',       city: 'New Delhi',  pin: '110017', lat: 28.5244, lng: 77.2090 },
  { name: 'Deepak Yadav',     phone: '+91 98001 11006', addr: 'Plot 8, Dwarka Sector 10',    city: 'New Delhi',  pin: '110075', lat: 28.5921, lng: 77.0460 },
  { name: 'Neha Kapoor',      phone: '+91 98001 11007', addr: '102, Mayur Vihar Phase 1',    city: 'New Delhi',  pin: '110091', lat: 28.6084, lng: 77.2993 },
  { name: 'Vijay Kumar',      phone: '+91 98001 11008', addr: '5A, Connaught Place',         city: 'New Delhi',  pin: '110001', lat: 28.6315, lng: 77.2167 },
  { name: 'Ritu Sharma',      phone: '+91 98001 11009', addr: 'Flat 301, Green Park Ext',    city: 'New Delhi',  pin: '110016', lat: 28.5598, lng: 77.2097 },
  { name: 'Suresh Patel',     phone: '+91 98001 11010', addr: 'H-55, Pitampura Block H',     city: 'New Delhi',  pin: '110034', lat: 28.7007, lng: 77.1335 },
  { name: 'Anita Bose',       phone: '+91 98001 11011', addr: '22, Karol Bagh Main Rd',      city: 'New Delhi',  pin: '110005', lat: 28.6510, lng: 77.1903 },
  { name: 'Manish Tiwari',    phone: '+91 98001 11012', addr: 'Unitech Cyber Park, Tower B', city: 'Gurugram',   pin: '122018', lat: 28.5082, lng: 77.0720 },
  { name: 'Pooja Nair',       phone: '+91 98001 11013', addr: 'Flat 12C, Rajouri Garden',    city: 'New Delhi',  pin: '110027', lat: 28.6490, lng: 77.1204 },
  { name: 'Arun Joshi',       phone: '+91 98001 11014', addr: '6, Model Town II',            city: 'New Delhi',  pin: '110009', lat: 28.7060, lng: 77.1878 },
  { name: 'Smita Rao',        phone: '+91 98001 11015', addr: '88, Patel Nagar West',        city: 'New Delhi',  pin: '110008', lat: 28.6533, lng: 77.1580 },
  { name: 'Kiran Pillai',     phone: '+91 98001 11016', addr: 'B-12, Noida Sector 62',       city: 'Noida',      pin: '201309', lat: 28.6270, lng: 77.3640 },
  { name: 'Tarun Malhotra',   phone: '+91 98001 11017', addr: '44A, Jangpura Extension',     city: 'New Delhi',  pin: '110014', lat: 28.5836, lng: 77.2417 },
  { name: 'Divya Khanna',     phone: '+91 98001 11018', addr: 'E-203, Vasundhara Enclave',   city: 'New Delhi',  pin: '110096', lat: 28.6083, lng: 77.3044 },
  { name: 'Rohit Das',        phone: '+91 98001 11019', addr: '17, Alaknanda Main Rd',       city: 'New Delhi',  pin: '110019', lat: 28.5354, lng: 77.2597 },
  { name: 'Meena Iyer',       phone: '+91 98001 11020', addr: 'Flat 8B, Kalkaji Extension',  city: 'New Delhi',  pin: '110019', lat: 28.5416, lng: 77.2590 },
  { name: 'Aryan Chopra',     phone: '+91 98001 11021', addr: 'A-45, Punjabi Bagh West',     city: 'New Delhi',  pin: '110026', lat: 28.6682, lng: 77.1310 },
  { name: 'Sanjana Pillai',   phone: '+91 98001 11022', addr: '221B, Sector 14 Gurgaon',     city: 'Gurugram',   pin: '122001', lat: 28.4730, lng: 77.0286 },
  { name: 'Varun Sinha',      phone: '+91 98001 11023', addr: 'Tower 4, Indirapuram GZB',    city: 'Ghaziabad',  pin: '201014', lat: 28.6459, lng: 77.3617 },
  { name: 'Tanya Bhatia',     phone: '+91 98001 11024', addr: 'Plot 22, Sector 28 Noida',    city: 'Noida',      pin: '201301', lat: 28.5742, lng: 77.3249 },
  { name: 'Rakesh Ahuja',     phone: '+91 98001 11025', addr: '8/12 WEA Karol Bagh',         city: 'New Delhi',  pin: '110005', lat: 28.6520, lng: 77.1900 },
  { name: 'Nandini Sharma',   phone: '+91 98001 11026', addr: 'C-101, Sushant Lok Phase I',  city: 'Gurugram',   pin: '122009', lat: 28.4736, lng: 77.0812 },
  { name: 'Pranav Mehrotra',  phone: '+91 98001 11027', addr: '15, Friends Colony East',     city: 'New Delhi',  pin: '110065', lat: 28.5769, lng: 77.2838 },
  { name: 'Shruti Dewan',     phone: '+91 98001 11028', addr: 'F-Block, Sector 18 Noida',    city: 'Noida',      pin: '201301', lat: 28.5710, lng: 77.3244 },
  { name: 'Kartik Malhotra',  phone: '+91 98001 11029', addr: 'House 7, R K Puram Sector 4', city: 'New Delhi',  pin: '110022', lat: 28.5667, lng: 77.1784 },
  { name: 'Ishita Ganguly',   phone: '+91 98001 11030', addr: 'Flat 201, Chittaranjan Park', city: 'New Delhi',  pin: '110019', lat: 28.5397, lng: 77.2594 },
  { name: 'Mohit Bahl',       phone: '+91 98001 11031', addr: '44, Sunder Nagar',            city: 'New Delhi',  pin: '110003', lat: 28.5924, lng: 77.2389 },
  { name: 'Gauri Srivastava', phone: '+91 98001 11032', addr: 'A-23, Sector 36 Noida',       city: 'Noida',      pin: '201307', lat: 28.5596, lng: 77.3405 },
  { name: 'Nikhil Anand',     phone: '+91 98001 11033', addr: '9/2, Safdarjung Enclave',     city: 'New Delhi',  pin: '110029', lat: 28.5687, lng: 77.2009 },
  { name: 'Poornima Kulkarni',phone: '+91 98001 11034', addr: 'Tower B, Emaar MGF',          city: 'Gurugram',   pin: '122002', lat: 28.4945, lng: 77.0852 },
  { name: 'Sumit Chadha',     phone: '+91 98001 11035', addr: '3, Hauz Khas Village',        city: 'New Delhi',  pin: '110016', lat: 28.5535, lng: 77.1988 },
  { name: 'Leena Basu',       phone: '+91 98001 11036', addr: 'C-37, Lajpat Nagar I',        city: 'New Delhi',  pin: '110024', lat: 28.5699, lng: 77.2339 },
  { name: 'Rohan Menon',      phone: '+91 98001 11037', addr: '201, Sector 9 Rohini',        city: 'New Delhi',  pin: '110085', lat: 28.7263, lng: 77.0966 },
  { name: 'Preethi Iyer',     phone: '+91 98001 11038', addr: 'B-2/14, Vasant Vihar',        city: 'New Delhi',  pin: '110057', lat: 28.5457, lng: 77.1648 },
  { name: 'Anupam Mishra',    phone: '+91 98001 11039', addr: 'RZF 774, Dwarka Sector 13',   city: 'New Delhi',  pin: '110078', lat: 28.5793, lng: 77.0412 },
  { name: 'Vandana Jha',      phone: '+91 98001 11040', addr: 'House 6, Shanti Niketan',     city: 'New Delhi',  pin: '110021', lat: 28.5545, lng: 77.1830 },
];

const DESCS = [
  'Electronics — Smartphone', 'Fashion — Kurta Set', 'Home Decor — Wall Art', 'Electronics — Earbuds',
  'Books — Set of 3', 'Kitchen — Pressure Cooker', 'Sports — Yoga Mat', 'Beauty — Skincare Kit',
  'Electronics — Power Bank', 'Fashion — Saree', 'Toys — Building Blocks', 'Electronics — Smart Watch',
  'Stationery — Notebook Pack', 'Electronics — Bluetooth Speaker', 'Fashion — Jeans', 'Home — Bedsheet Set',
  'Electronics — USB Hub', 'Kitchen — Air Fryer', 'Books — Novel', 'Electronics — Tablet Cover',
  'Footwear — Running Shoes', 'Health — Protein Powder', 'Appliances — Electric Kettle', 'Fashion — Blazer',
  'Electronics — Laptop Stand', 'Garden — Plant Kit', 'Kitchen — Knife Set', 'Electronics — Webcam',
  'Sports — Cricket Bat', 'Beauty — Perfume Set',
];

const INSTR = [
  'Call before delivery', 'Leave with security', 'Ring doorbell twice', 'Call on arrival',
  undefined, undefined, undefined, undefined, undefined, undefined,
];

// ─── Seeded RNG ───────────────────────────────────────────────────────────────

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return (): number => {
    s = Math.imul(1664525, s) + 1013904223;
    return (s >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

// ─── DemoEngine ───────────────────────────────────────────────────────────────

export class DemoEngine {
  private rng: () => number;
  private sessionSeed: number;

  constructor() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    this.sessionSeed = today.getTime() / 1000;
    this.rng = seededRng(this.sessionSeed);
  }

  /** Generate count orders spread realistically across today's delivery window (08:00–19:00). */
  generateOrders(count: number = 35): Order[] {
    const rng = seededRng(this.sessionSeed + 1);
    const now = new Date();

    const dayStart = new Date();
    dayStart.setHours(8, 0, 0, 0);
    const dayEnd = new Date();
    dayEnd.setHours(19, 0, 0, 0);
    const windowMs = dayEnd.getTime() - dayStart.getTime();

    // Shuffle customers for this session
    const pool = [...CUSTOMERS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const orders: Order[] = [];

    for (let i = 0; i < count; i++) {
      const cust = pool[i % pool.length];
      const fraction = i / count;
      const jitter = (rng() - 0.5) * 25 * 60 * 1000; // ±12.5 min
      const expectedMs = dayStart.getTime() + fraction * windowMs + jitter;
      const expectedDelivery = new Date(Math.max(dayStart.getTime(), Math.min(dayEnd.getTime(), expectedMs)));

      const minutesAgo = (now.getTime() - expectedDelivery.getTime()) / 60000;
      const status = this._statusForTime(rng, minutesAgo);

      const isCod = rng() < 0.38;
      const codAmount = isCod ? Math.round((rng() * 1400 + 100) / 10) * 10 : 0;

      const createdAt = new Date(expectedDelivery.getTime() - 3 * 60 * 60 * 1000).toISOString();
      const updatedAt = status === 'delivered' || status === 'attempted' || status === 'exception'
        ? new Date(expectedDelivery.getTime() + Math.floor(rng() * 20) * 60 * 1000).toISOString()
        : new Date().toISOString();

      orders.push({
        id: `demo-ord-${String(i + 1).padStart(3, '0')}`,
        tracking_number: `RS2026${10001 + i}`,
        external_ref: `EXT-${9000 + i}`,
        customer: {
          name: cust.name,
          phone: cust.phone,
          address_line1: cust.addr,
          city: cust.city,
          pincode: cust.pin,
          lat: cust.lat + (rng() - 0.5) * 0.005,
          lng: cust.lng + (rng() - 0.5) * 0.005,
          delivery_instructions: pick(rng, INSTR) ?? undefined,
        },
        payment_type: isCod ? 'cod' : 'prepaid',
        cod_amount: codAmount,
        weight_kg: parseFloat((rng() * 4 + 0.3).toFixed(1)),
        priority: Math.ceil(rng() * 3),
        status,
        attempt_count: status === 'attempted' || status === 'exception' ? 1 : (status === 'delivered' ? 1 : 0),
        max_attempts: 3,
        expected_delivery: expectedDelivery.toISOString(),
        packages: [{
          barcode: `BC${String(i + 1).padStart(6, '0')}`,
          description: pick(rng, DESCS),
          weight_kg: parseFloat((rng() * 3 + 0.2).toFixed(1)),
          is_fragile: rng() < 0.12,
          is_hazardous: false,
        }],
        created_at: createdAt,
        updated_at: updatedAt,
      });
    }

    return orders;
  }

  /** Generate a Trip that wraps the given orders. */
  generateTrip(orders: Order[]): Trip {
    const today = new Date().toISOString().split('T')[0];
    const delivered = orders.filter(o => o.status === 'delivered').length;
    const attempted = orders.filter(o => o.status === 'attempted').length;
    const completed = delivered + attempted + orders.filter(o => o.status === 'exception').length;
    const kmPerStop = 1.8 + this.rng() * 1.2;

    return {
      id: 'demo-trip-001',
      route: {
        id: 'demo-route-001',
        code: 'DEL-NCR-A1',
        route_date: today,
        total_stops: orders.length,
        name: 'Delhi NCR — Zone A',
      } as any,
      driver: {
        id: 'demo-rider-001',
        name: 'Arjun Sharma',
        employee_id: 'DEMO001',
      },
      vehicle: {
        id: 'demo-vehicle-001',
        registration_number: 'DL 1C AB 4572',
        license_plate: 'DL 1C AB 4572',
        vehicle_type: 'two_wheeler',
      } as any,
      status: 'started',
      started_at: (() => { const d = new Date(); d.setHours(8, 15, 0, 0); return d.toISOString(); })(),
      stops_completed: completed,
      stops_total: orders.length,
      total_km: parseFloat((completed * kmPerStop).toFixed(1)),
    };
  }

  /** Generate RouteStops from orders + trip. */
  generateRouteStops(trip: Trip, orders: Order[]): RouteStop[] {
    return orders.map((o, i): RouteStop => {
      const stopStatus: StopStatus =
        o.status === 'delivered' ? 'delivered' :
        o.status === 'attempted' ? 'attempted' :
        o.status === 'exception' ? 'exception' : 'pending';

      const estArr = new Date(o.expected_delivery);
      return {
        sequence_number: i + 1,
        order_id: o.id,
        tracking_number: o.tracking_number,
        customer_name: o.customer.name,
        address: `${o.customer.address_line1}, ${o.customer.city}`,
        lat: o.customer.lat,
        lng: o.customer.lng,
        payment_type: o.payment_type,
        cod_amount: o.cod_amount,
        status: stopStatus,
        estimated_arrival: estArr.toISOString(),
        actual_arrival: stopStatus !== 'pending' ? new Date(estArr.getTime() + 5 * 60000).toISOString() : undefined,
      };
    });
  }

  /** Compute rider metrics from current order array. */
  computeMetrics(orders: Order[], trip?: Trip): DemoMetrics {
    const delivered = orders.filter(o => o.status === 'delivered').length;
    const attempted = orders.filter(o => o.status === 'attempted').length;
    const failed = orders.filter(o => o.status === 'exception').length;
    const remaining = orders.filter(o => o.status === 'out_for_delivery' || o.status === 'at_hub').length;
    const total = orders.length;
    const codCollected = orders
      .filter(o => o.status === 'delivered' && o.payment_type === 'cod')
      .reduce((s, o) => s + o.cod_amount, 0);

    const BASE_PAY = 300;
    const PER_DELIVERY = 18;
    const PER_ATTEMPT = 8;
    const earningsToday = BASE_PAY + delivered * PER_DELIVERY + attempted * PER_ATTEMPT;

    const kmPerStop = 1.9;
    const distanceKm = parseFloat(((delivered + attempted + failed) * kmPerStop).toFixed(1));
    const successRate = (delivered + attempted + failed) > 0
      ? Math.round((delivered / (delivered + attempted + failed)) * 100)
      : 0;

    return {
      ordersAssigned: total,
      ordersDelivered: delivered,
      ordersAttempted: attempted,
      ordersFailed: failed,
      ordersRemaining: remaining,
      successRate,
      distanceKm,
      earningsToday,
      codCollected,
      lastUpdated: new Date().toISOString(),
    };
  }

  /** Build an initial activity feed from orders that already have completed statuses. */
  generateInitialFeed(orders: Order[]): ActivityEvent[] {
    const events: ActivityEvent[] = [];
    const completed = orders.filter(
      o => o.status === 'delivered' || o.status === 'attempted' || o.status === 'exception',
    ).sort((a, b) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());

    for (const o of completed.slice(-12)) {
      events.push(this._orderToEvent(o));
    }

    // Add a synthetic morning "trip started" event at the top
    const tripStart = new Date();
    tripStart.setHours(8, 15, 0, 0);
    events.unshift({
      id: 'evt-trip-start',
      type: 'picked_up',
      icon: '🚀',
      message: 'Trip started — 35 orders loaded',
      customerName: 'Dispatch Hub',
      timestamp: tripStart,
    });

    return events.slice(-15); // keep last 15
  }

  /**
   * Tick the engine: advance one pending order to the next status.
   * Call every few minutes to simulate live activity.
   * Returns updated orders + optional new activity event.
   */
  tickOrders(orders: Order[]): { orders: Order[]; event: ActivityEvent | null } {
    const pending = orders.filter(o => o.status === 'out_for_delivery');
    if (pending.length === 0) return { orders, event: null };

    const rng = seededRng(Date.now());
    const target = pending[Math.floor(rng() * pending.length)];

    const newStatus: OrderStatus = rng() < 0.78 ? 'delivered' : (rng() < 0.6 ? 'attempted' : 'exception');
    const updated: Order[] = orders.map(o =>
      o.id === target.id
        ? { ...o, status: newStatus, updated_at: new Date().toISOString() }
        : o,
    );

    const event = this._orderToEvent({ ...target, status: newStatus });
    return { orders: updated, event };
  }

  /** Generate a random "new assignment" event (called occasionally by ticker). */
  generateAssignmentEvent(): ActivityEvent {
    const rng = seededRng(Date.now() + 77);
    const cust = pick(rng, CUSTOMERS);
    return {
      id: `evt-assign-${Date.now()}`,
      type: 'assigned',
      icon: '📦',
      message: `New order assigned — ${pick(rng, DESCS)}`,
      customerName: cust.name,
      timestamp: new Date(),
    };
  }

  // ─── Private ─────────────────────────────────────────────────────────────────

  private _statusForTime(rng: () => number, minutesAgo: number): OrderStatus {
    if (minutesAgo > 120) {
      const r = rng();
      if (r < 0.78) return 'delivered';
      if (r < 0.90) return 'attempted';
      return 'exception';
    }
    if (minutesAgo > 15) {
      const r = rng();
      if (r < 0.55) return 'delivered';
      if (r < 0.82) return 'out_for_delivery';
      return 'attempted';
    }
    if (minutesAgo > -45) return 'out_for_delivery';
    if (minutesAgo > -180) return 'out_for_delivery';
    return 'at_hub';
  }

  private _orderToEvent(o: Order): ActivityEvent {
    switch (o.status) {
      case 'delivered':
        return {
          id: `evt-${o.id}`,
          type: o.payment_type === 'cod' ? 'cod_collected' : 'delivered',
          icon: o.payment_type === 'cod' ? '💰' : '✅',
          message: o.payment_type === 'cod'
            ? `Delivered & ₹${o.cod_amount} COD collected`
            : 'Order delivered successfully',
          customerName: o.customer.name,
          timestamp: new Date(o.updated_at),
        };
      case 'attempted':
        return {
          id: `evt-${o.id}`,
          type: 'attempted',
          icon: '📵',
          message: 'Customer unavailable — rescheduled',
          customerName: o.customer.name,
          timestamp: new Date(o.updated_at),
        };
      case 'exception':
        return {
          id: `evt-${o.id}`,
          type: 'failed',
          icon: '⚠️',
          message: 'Delivery exception raised',
          customerName: o.customer.name,
          timestamp: new Date(o.updated_at),
        };
      default:
        return {
          id: `evt-${o.id}`,
          type: 'assigned',
          icon: '📦',
          message: 'Order assigned',
          customerName: o.customer.name,
          timestamp: new Date(o.updated_at),
        };
    }
  }
}

/** Singleton — keeps state stable across re-renders. */
export const demoEngine = new DemoEngine();
