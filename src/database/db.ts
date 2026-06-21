import type { Order, Trip, RouteStop } from '../types';

const _db: { orders: Order[]; trips: Trip[]; stops: RouteStop[] } = { orders: [], trips: [], stops: [] };

export function getOrders(): Order[] { return _db.orders; }
export function getActiveTrip(): Trip | null { return _db.trips.find(t => t.status === 'started') ?? null; }
export function getRouteStops(_tripId: string): RouteStop[] { return _db.stops; }
export function upsertOrder(_order: Order) {}
export function upsertTrip(_trip: Trip) {}
export function updateOrderStatus(_id: string, _status: string) {}
export function updateStopStatus(_orderId: string, _status: string) {}
export function insertDeliveryAttempt(_attempt: any) {}
export function insertPODRecord(_pod: any) {}
export function insertPOD(_pod: any) {}
export function insertCashCollection(_cash: any) {}
export function insertException(_exc: any) {}
export function getCashForTrip(_tripId: string): any[] { return []; }
export function initDB() {}
