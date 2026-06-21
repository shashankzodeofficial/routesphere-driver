import type { RouteStop } from '../types';

// Preview stub — no background timer needed in Expo Go

export function startGeofenceMonitoring(
  _stops: RouteStop[],
  _getPosition: () => Promise<{ lat: number; lng: number } | null>,
  _onEntry: (stop: RouteStop) => void,
): void {
  // no-op in preview
}

export function stopGeofenceMonitoring(): void {
  // no-op in preview
}

export function hasEnteredGeofence(_orderId: string): boolean {
  return true; // always entered in preview
}
