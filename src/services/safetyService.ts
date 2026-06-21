import { Linking } from 'react-native';
import type { SafetyIncident, SOSAlert, EmergencyContact, IncidentType, IncidentSeverity } from '../types';

// Preview mock data
const MOCK_INCIDENTS: SafetyIncident[] = [
  {
    id: 'INC-001', driver_id: 'DRV-001', trip_id: 'TRIP-001',
    incident_type: 'accident', severity: 'high', status: 'reported',
    title: 'Road Accident', description: 'Minor collision at Silk Board junction. No injuries. Vehicle has front bumper damage.',
    lat: 12.9175, lng: 77.6225, accuracy_m: 12,
    photo_ids: [], reported_at: new Date(Date.now() - 35 * 60000).toISOString(),
    emergency_services_called: false,
  },
  {
    id: 'INC-002', driver_id: 'DRV-002', trip_id: 'TRIP-002',
    incident_type: 'vehicle_breakdown', severity: 'medium', status: 'acknowledged',
    title: 'Vehicle Breakdown', description: 'Engine overheating on Hosur Road. Pulled over safely. Waiting for roadside assistance.',
    lat: 12.8956, lng: 77.6401, accuracy_m: 18,
    photo_ids: [], reported_at: new Date(Date.now() - 90 * 60000).toISOString(),
    emergency_services_called: false,
  },
  {
    id: 'INC-003', driver_id: 'DRV-003',
    incident_type: 'theft', severity: 'critical', status: 'responding',
    title: 'Theft / Robbery', description: 'Two packages stolen at knifepoint near Koramangala. Police informed. Driver is safe.',
    lat: 12.9352, lng: 77.6245, accuracy_m: 25,
    photo_ids: [], reported_at: new Date(Date.now() - 15 * 60000).toISOString(),
    emergency_services_called: true,
  },
];

let mockContacts: EmergencyContact[] = [
  { id: 'EC-001', name: 'Rajesh Kumar', phone: '9876500001', relation: 'Spouse', is_primary: true },
];

export async function triggerSOS(params: {
  driverId: string; driverName: string; driverPhone: string; tripId?: string;
}): Promise<SOSAlert> {
  console.log('[Preview] SOS triggered', params);
  return {
    id: `SOS-${Date.now()}`,
    driver_id: params.driverId,
    driver_name: params.driverName,
    driver_phone: params.driverPhone,
    trip_id: params.tripId,
    lat: 12.9716, lng: 77.5946, accuracy_m: 15,
    triggered_at: new Date().toISOString(),
    is_cancelled: false,
  };
}

export async function cancelSOS(sosId: string): Promise<void> {
  console.log('[Preview] SOS cancelled', sosId);
}

export function callEmergencyServices(): void {
  Linking.openURL('tel:112').catch(() => {});
}

export function callEmergencyContact(phone: string): void {
  Linking.openURL(`tel:${phone}`).catch(() => {});
}

export async function submitIncident(params: {
  driverId: string; tripId?: string; incidentType: IncidentType;
  severity: IncidentSeverity; title: string; description: string;
  photoIds?: string[]; vehicleRegistration?: string; emergencyServicesCalled?: boolean;
}): Promise<SafetyIncident> {
  await new Promise(r => setTimeout(r, 600));
  console.log('[Preview] Incident submitted', params);
  return {
    id: `INC-${Date.now()}`,
    driver_id: params.driverId,
    trip_id: params.tripId,
    incident_type: params.incidentType,
    severity: params.severity,
    status: 'reported',
    title: params.title,
    description: params.description,
    lat: 12.9716, lng: 77.5946, accuracy_m: 15,
    photo_ids: params.photoIds ?? [],
    reported_at: new Date().toISOString(),
    emergency_services_called: params.emergencyServicesCalled ?? false,
    vehicle_registration: params.vehicleRegistration,
  };
}

export async function getDriverIncidents(_driverId: string): Promise<SafetyIncident[]> {
  return MOCK_INCIDENTS;
}

export async function getAllIncidents(): Promise<SafetyIncident[]> {
  return MOCK_INCIDENTS;
}

export async function getEmergencyContacts(): Promise<EmergencyContact[]> {
  await new Promise(r => setTimeout(r, 300));
  return [...mockContacts];
}

export async function saveEmergencyContact(contact: Omit<EmergencyContact, 'id'>): Promise<EmergencyContact> {
  const full: EmergencyContact = { ...contact, id: `EC-${Date.now()}` };
  mockContacts.push(full);
  return full;
}

export async function deleteEmergencyContact(id: string): Promise<void> {
  mockContacts = mockContacts.filter(c => c.id !== id);
}
