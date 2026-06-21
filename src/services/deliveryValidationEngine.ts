import uuid from 'react-native-uuid';
import type { Order, Trip, GPSPoint, ValidationResult, ValidationChecks, ValidationStatus } from '../types';

const RADIUS_HARD_FAIL_M = 300;
const RADIUS_WARNING_M   = 150;
const GPS_MAX_ACCURACY_M = 50;
const GEOFENCE_ZONE_M    = 500;

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6_371_000;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Preview: mock GPS ~180m from ORD-003 (Vikram Singh) — shows radius warning state
const MOCK_GPS: GPSPoint = {
  lat: 12.9799,
  lng: 77.6423,
  accuracy_m: 18,
  speed_kmh: 0,
  bearing_deg: 0,
  is_mocked: false,
  recorded_at: new Date().toISOString(),
};

export async function runDeliveryValidation(order: Order, trip: Trip, driverId: string): Promise<ValidationResult> {
  await new Promise(r => setTimeout(r, 1200)); // simulate check time

  const gps = MOCK_GPS;
  const custLat = order.customer.lat ?? 0;
  const custLng = order.customer.lng ?? 0;
  const dist = custLat ? Math.round(haversineDistance(gps.lat, gps.lng, custLat, custLng)) : 0;

  const radiusStatus: ValidationStatus = dist > RADIUS_HARD_FAIL_M ? 'failed' : dist > RADIUS_WARNING_M ? 'warning' : 'passed';
  const hour = new Date().getHours();

  const checks: ValidationChecks = {
    radius: {
      status: radiusStatus,
      distance_m: dist,
      max_hard_fail_m: RADIUS_HARD_FAIL_M,
      max_warning_m: RADIUS_WARNING_M,
      customer_lat: custLat,
      customer_lng: custLng,
      rider_lat: gps.lat,
      rider_lng: gps.lng,
    },
    gps: {
      status: gps.accuracy_m > GPS_MAX_ACCURACY_M ? 'warning' : 'passed',
      accuracy_m: gps.accuracy_m,
      max_accuracy_m: GPS_MAX_ACCURACY_M,
      is_mocked: gps.is_mocked,
    },
    geofence: {
      status: dist <= GEOFENCE_ZONE_M ? 'passed' : 'warning',
      entered_zone: dist <= GEOFENCE_ZONE_M,
      zone_radius_m: GEOFENCE_ZONE_M,
      distance_m: dist,
    },
    timestamp: {
      status: (hour >= 7 && hour < 21) ? 'passed' : 'warning',
      current_hour: hour,
      allowed_start_hour: 7,
      allowed_end_hour: 21,
      is_within_window: hour >= 7 && hour < 21,
    },
    device: {
      status: 'passed',
      is_emulator: false,
      gps_is_mocked: false,
      has_mock_location: false,
    },
  };

  const statuses = Object.values(checks).map((c: any) => c.status);
  const hasFailed  = statuses.includes('failed');
  const hasWarning = statuses.includes('warning');
  const hardFail   = checks.radius.status === 'failed' || checks.gps.status === 'failed' || checks.device.status === 'failed';

  return {
    validation_id: String(uuid.v4()),
    order_id: order.id,
    trip_id: trip.id,
    driver_id: driverId,
    validated_at: new Date().toISOString(),
    checks,
    overall_status: hasFailed ? 'failed' : hasWarning ? 'warning' : 'passed',
    can_proceed: !hardFail,
    requires_override: hardFail,
  };
}

export function getFailedCheckNames(checks: ValidationChecks): string[] {
  const names: string[] = [];
  if (checks.radius.status    === 'failed') names.push('Delivery Radius');
  if (checks.gps.status       === 'failed') names.push('GPS Accuracy');
  if (checks.geofence.status  === 'failed') names.push('Geofence Entry');
  if (checks.timestamp.status === 'failed') names.push('Time Window');
  if (checks.device.status    === 'failed') names.push('Device Integrity');
  return names;
}
