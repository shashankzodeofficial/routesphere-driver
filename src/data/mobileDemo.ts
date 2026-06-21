import type { User, Order, Trip, RouteStop } from '../types';

// ─── Demo credentials ─────────────────────────────────────────
export const DEMO_EMPLOYEE_ID = 'DEMO001';
export const DEMO_PIN = '1234';

// ─── Demo rider profile ───────────────────────────────────────
export const DEMO_USER: User = {
  id:            'demo-rider-001',
  employee_id:   'DEMO001',
  first_name:    'Arjun',
  last_name:     'Sharma',
  phone:         '+91 98765 43210',
  role:          'driver',
  hub_id:        'hub-delhi-central',
  hub_name:      'Delhi Central Hub',
  hub_timezone:  'Asia/Kolkata',
  status:        'active',
  last_login_at: new Date().toISOString(),
};

// ─── Demo orders (20 orders — realistic mix) ──────────────────
const RAW: Array<{
  name: string; phone: string; addr: string; city: string; pin: string;
  status: Order['status']; pay: Order['payment_type']; cod: number; desc: string;
}> = [
  { name: 'Priya Mehta',    phone: '+91 98001 11001', addr: '14, Lajpat Nagar III',       city: 'New Delhi',  pin: '110024', status: 'delivered',       pay: 'cod',     cod: 450,  desc: 'Electronics — Smartphone' },
  { name: 'Rahul Gupta',    phone: '+91 98001 11002', addr: 'B-204, DLF Phase 2',         city: 'Gurugram',   pin: '122002', status: 'delivered',       pay: 'prepaid', cod: 0,    desc: 'Fashion — Kurta Set' },
  { name: 'Sunita Verma',   phone: '+91 98001 11003', addr: '7, Vasant Kunj Sector C',    city: 'New Delhi',  pin: '110070', status: 'delivered',       pay: 'prepaid', cod: 0,    desc: 'Home Decor — Wall Art' },
  { name: 'Amit Singh',     phone: '+91 98001 11004', addr: '33, Rohini Sector 11',       city: 'New Delhi',  pin: '110085', status: 'delivered',       pay: 'cod',     cod: 780,  desc: 'Electronics — Earbuds' },
  { name: 'Kavya Reddy',    phone: '+91 98001 11005', addr: 'C-12, Saket South End',      city: 'New Delhi',  pin: '110017', status: 'delivered',       pay: 'prepaid', cod: 0,    desc: 'Books — Set of 3' },
  { name: 'Deepak Yadav',   phone: '+91 98001 11006', addr: 'Plot 8, Dwarka Sector 10',   city: 'New Delhi',  pin: '110075', status: 'delivered',       pay: 'cod',     cod: 1200, desc: 'Kitchen — Pressure Cooker' },
  { name: 'Neha Kapoor',    phone: '+91 98001 11007', addr: '102, Mayur Vihar Phase 1',   city: 'New Delhi',  pin: '110091', status: 'delivered',       pay: 'prepaid', cod: 0,    desc: 'Sports — Yoga Mat' },
  { name: 'Vijay Kumar',    phone: '+91 98001 11008', addr: '5A, Connaught Place',        city: 'New Delhi',  pin: '110001', status: 'delivered',       pay: 'prepaid', cod: 0,    desc: 'Beauty — Skincare Kit' },
  { name: 'Ritu Sharma',    phone: '+91 98001 11009', addr: 'Flat 301, Green Park Ext',   city: 'New Delhi',  pin: '110016', status: 'out_for_delivery', pay: 'cod',     cod: 340,  desc: 'Electronics — Power Bank' },
  { name: 'Suresh Patel',   phone: '+91 98001 11010', addr: 'H-55, Pitampura Block H',    city: 'New Delhi',  pin: '110034', status: 'out_for_delivery', pay: 'prepaid', cod: 0,    desc: 'Fashion — Saree' },
  { name: 'Anita Bose',     phone: '+91 98001 11011', addr: '22, Karol Bagh Main Rd',     city: 'New Delhi',  pin: '110005', status: 'out_for_delivery', pay: 'prepaid', cod: 0,    desc: 'Toys — Building Blocks' },
  { name: 'Manish Tiwari',  phone: '+91 98001 11012', addr: 'Unitech Cyber Park, Tower B', city: 'Gurugram',  pin: '122018', status: 'out_for_delivery', pay: 'cod',     cod: 950,  desc: 'Electronics — Smart Watch' },
  { name: 'Pooja Nair',     phone: '+91 98001 11013', addr: 'Flat 12C, Rajouri Garden',   city: 'New Delhi',  pin: '110027', status: 'attempted',       pay: 'prepaid', cod: 0,    desc: 'Stationery — Notebook Pack' },
  { name: 'Arun Joshi',     phone: '+91 98001 11014', addr: '6, Model Town II',           city: 'New Delhi',  pin: '110009', status: 'attempted',       pay: 'cod',     cod: 620,  desc: 'Electronics — Bluetooth Speaker' },
  { name: 'Smita Rao',      phone: '+91 98001 11015', addr: '88, Patel Nagar West',       city: 'New Delhi',  pin: '110008', status: 'exception',       pay: 'prepaid', cod: 0,    desc: 'Fashion — Jeans' },
  { name: 'Kiran Pillai',   phone: '+91 98001 11016', addr: 'B-12, Noida Sector 62',      city: 'Noida',      pin: '201309', status: 'out_for_delivery', pay: 'prepaid', cod: 0,    desc: 'Home — Bedsheet Set' },
  { name: 'Tarun Malhotra', phone: '+91 98001 11017', addr: '44A, Jangpura Extension',    city: 'New Delhi',  pin: '110014', status: 'out_for_delivery', pay: 'cod',     cod: 280,  desc: 'Electronics — USB Hub' },
  { name: 'Divya Khanna',   phone: '+91 98001 11018', addr: 'E-203, Vasundhara Enclave',  city: 'New Delhi',  pin: '110096', status: 'delivered',        pay: 'prepaid', cod: 0,    desc: 'Kitchen — Air Fryer' },
  { name: 'Rohit Das',      phone: '+91 98001 11019', addr: '17, Alaknanda Main Rd',      city: 'New Delhi',  pin: '110019', status: 'delivered',        pay: 'prepaid', cod: 0,    desc: 'Books — Novel' },
  { name: 'Meena Iyer',     phone: '+91 98001 11020', addr: 'Flat 8B, Kalkaji Extension', city: 'New Delhi',  pin: '110019', status: 'at_hub',          pay: 'cod',     cod: 1500, desc: 'Electronics — Tablet Cover' },
];

export const DEMO_ORDERS: Order[] = RAW.map((r, i) => ({
  id:             `demo-ord-${String(i + 1).padStart(3, '0')}`,
  tracking_number: `RS2026${10001 + i}`,
  external_ref:   `EXT-${9000 + i}`,
  customer: {
    name:     r.name,
    phone:    r.phone,
    address_line1: r.addr,
    city:     r.city,
    pincode:  r.pin,
    delivery_instructions: i % 5 === 0 ? 'Call before delivery' : undefined,
  },
  payment_type:      r.pay,
  cod_amount:        r.cod,
  weight_kg:         parseFloat((0.5 + (i % 5) * 0.4).toFixed(1)),
  priority:          i < 3 ? 1 : 2,
  status:            r.status,
  attempt_count:     r.status === 'attempted' ? 1 : 0,
  max_attempts:      3,
  expected_delivery: new Date().toISOString().split('T')[0],
  packages: [{ barcode: `BAR${10000 + i}`, description: r.desc, is_fragile: i % 7 === 0, is_hazardous: false }],
  notes:    i % 8 === 0 ? 'Fragile — handle with care' : undefined,
  created_at: new Date(Date.now() - (20 - i) * 3600000).toISOString(),
  updated_at: new Date(Date.now() - i * 600000).toISOString(),
}));

// ─── Demo trip ────────────────────────────────────────────────
export const DEMO_TRIP: Trip = {
  id: 'demo-trip-001',
  route: {
    id:         'demo-route-001',
    code:       'DEL-A-001',
    route_date: new Date().toISOString().split('T')[0],
    total_stops: 20,
  },
  driver: { id: DEMO_USER.id, name: 'Arjun Sharma', employee_id: 'DEMO001' },
  vehicle: { id: 'VH-DL-001', registration_number: 'DL 4C AB 1234', vehicle_type: 'two_wheeler' },
  status:          'started',
  started_at:      new Date(Date.now() - 2.5 * 3600000).toISOString(),
  stops_completed: DEMO_ORDERS.filter(o => o.status === 'delivered').length,
  stops_total:     20,
  total_km:        34.2,
};

// ─── Demo route stops ─────────────────────────────────────────
const STOP_STATUS_MAP: Record<Order['status'], RouteStop['status']> = {
  delivered:       'delivered',
  attempted:       'attempted',
  exception:       'exception',
  out_for_delivery:'pending',
  at_hub:          'pending',
  created:         'pending',
  returned_to_hub: 'pending',
  cancelled:       'pending',
};

export const DEMO_STOPS: RouteStop[] = DEMO_ORDERS.map((o, i) => ({
  sequence_number:  i + 1,
  order_id:         o.id,
  tracking_number:  o.tracking_number,
  customer_name:    o.customer.name,
  address:          `${o.customer.address_line1}, ${o.customer.city} ${o.customer.pincode}`,
  lat:              28.6139 + (i - 10) * 0.008,
  lng:              77.2090 + (i - 10) * 0.006,
  payment_type:     o.payment_type,
  cod_amount:       o.cod_amount,
  status:           STOP_STATUS_MAP[o.status] ?? 'pending',
  estimated_arrival: new Date(Date.now() + (i - 8) * 900000).toISOString(),
  actual_arrival:   o.status === 'delivered'
    ? new Date(Date.now() - (18 - i) * 900000).toISOString()
    : undefined,
}));
