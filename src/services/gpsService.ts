export function startGPSTracking(_tripId: string) {}
export function stopGPSTracking() {}
const MOCK_POSITION = { lat: 12.9716, lng: 77.5946, accuracy_m: 10, speed_kmh: 0, bearing_deg: 0, is_mocked: false, recorded_at: new Date().toISOString() };
export async function getCurrentLocation() { return MOCK_POSITION; }
export async function getCurrentPosition() { return MOCK_POSITION; }
