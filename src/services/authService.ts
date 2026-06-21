import type { User, AuthTokens } from '../types';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: User;
}

const DEMO_USER: User = {
  id: 'DRV-001',
  employee_id: 'EMP-1042',
  first_name: 'Arjun',
  last_name: 'Sharma',
  phone: '9876543210',
  role: 'driver',
  hub_id: 'HUB-BLR-01',
  hub_name: 'Bengaluru Central Hub',
  hub_timezone: 'Asia/Kolkata',
  status: 'active',
  last_login_at: new Date().toISOString(),
};

export async function loginWithPIN(
  employeeId: string,
  pin: string,
  _deviceId: string,
  _appVersion: string,
): Promise<LoginResponse> {
  await new Promise(r => setTimeout(r, 800));
  if (pin === '1234' || pin.length >= 4) {
    return {
      access_token: 'preview-access-token',
      refresh_token: 'preview-refresh-token',
      expires_in: 3600,
      token_type: 'Bearer',
      user: { ...DEMO_USER, employee_id: employeeId || DEMO_USER.employee_id },
    };
  }
  throw new Error('Invalid PIN. Use any 4+ digit PIN in preview mode.');
}

export async function loginWithBiometric(
  _employeeId: string,
  _deviceId: string,
  _appVersion: string,
): Promise<LoginResponse> {
  throw new Error('Biometric not available in preview');
}

export async function storeTokens(_tokens: AuthTokens): Promise<void> {}
export async function loadTokens(): Promise<AuthTokens | null> { return null; }
export async function clearTokens(): Promise<void> {}
export async function isBiometricAvailable(): Promise<boolean> { return false; }
export async function getBiometryType(): Promise<string | null> { return null; }
export async function promptBiometric(): Promise<boolean> { return false; }
export async function enrollBiometric(): Promise<string> { return ''; }
export async function getBiometricToken(): Promise<string | null> { return null; }
export async function isBiometricEnrolled(): Promise<boolean> { return false; }
export function validatePIN(pin: string): boolean { return /^\d{4,6}$/.test(pin); }
