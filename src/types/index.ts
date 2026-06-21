// ─── Auth ────────────────────────────────────────────────────
export interface User {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: UserRole;
  hub_id: string;
  hub_name: string;
  hub_timezone: string;
  status: UserStatus;
  last_login_at?: string;
}

export type UserRole = 'driver' | 'supervisor' | 'hub_manager' | 'operations_manager' | 'admin' | 'finance';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending_verification';

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

// ─── Orders ──────────────────────────────────────────────────
export interface Order {
  id: string;
  tracking_number: string;
  external_ref?: string;
  customer: Customer;
  payment_type: PaymentType;
  cod_amount: number;
  weight_kg: number;
  priority: number;
  status: OrderStatus;
  attempt_count: number;
  max_attempts: number;
  expected_delivery: string;
  packages: Package[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
  delivery_instructions?: string;
  preferences?: CustomerPreferences;
}

export interface CustomerPreferences {
  call_before_delivery: boolean;
  leave_with_security: boolean;
  avoid_afternoon_delivery: boolean;
  preferred_delivery_time?: 'morning' | 'afternoon' | 'evening' | 'anytime';
  preferred_contact_method: 'call' | 'whatsapp' | 'sms';
  gate_code?: string;
  landmark?: string;
  fragile_handling: boolean;
  custom_instructions?: string;
}

export interface CustomerNotification {
  id: string;
  order_id: string;
  customer_phone: string;
  notification_type: CustomerNotificationType;
  sms_body: string;
  whatsapp_body: string;
  push_title: string;
  push_body: string;
  status: 'sent' | 'failed' | 'pending';
  sent_at: string;
  error?: string;
}

export type CustomerNotificationType =
  | 'rider_started'
  | 'rider_arriving'
  | 'delivery_completed'
  | 'delivery_delayed';

// ─── Delivery Validation (Phase 10B) ─────────────────────────

export type ValidationStatus = 'passed' | 'warning' | 'failed';

export interface ValidationResult {
  validation_id: string;
  order_id: string;
  trip_id: string;
  driver_id: string;
  validated_at: string;
  checks: ValidationChecks;
  overall_status: ValidationStatus;
  can_proceed: boolean;
  requires_override: boolean;
  override?: SupervisorOverride;
}

export interface ValidationChecks {
  radius: RadiusCheck;
  gps: GPSCheck;
  geofence: GeofenceCheck;
  timestamp: TimestampCheck;
  device: DeviceCheck;
  otp?: OTPValidationCheck;
  pod?: PODCheck;
}

export interface RadiusCheck {
  status: ValidationStatus;
  distance_m: number;
  max_hard_fail_m: number;
  max_warning_m: number;
  customer_lat: number;
  customer_lng: number;
  rider_lat: number;
  rider_lng: number;
}

export interface GPSCheck {
  status: ValidationStatus;
  accuracy_m: number;
  max_accuracy_m: number;
  is_mocked: boolean;
}

export interface GeofenceCheck {
  status: ValidationStatus;
  entered_zone: boolean;
  zone_radius_m: number;
  distance_m: number;
}

export interface TimestampCheck {
  status: ValidationStatus;
  current_hour: number;
  allowed_start_hour: number;
  allowed_end_hour: number;
  is_within_window: boolean;
}

export interface DeviceCheck {
  status: ValidationStatus;
  is_emulator: boolean;
  gps_is_mocked: boolean;
  has_mock_location: boolean;
}

export interface OTPValidationCheck {
  status: ValidationStatus;
  verified: boolean;
  attempts: number;
  max_attempts: number;
}

export interface PODCheck {
  status: ValidationStatus;
  has_signature: boolean;
  has_photo: boolean;
  has_otp: boolean;
  required_types: string[];
  missing_types: string[];
}

export interface SupervisorOverride {
  id: string;
  supervisor_employee_id: string;
  supervisor_name: string;
  override_reason: OverrideReason;
  notes?: string;
  overridden_at: string;
  failed_checks: string[];
}

export type OverrideReason =
  | 'gps_signal_poor'
  | 'address_error'
  | 'customer_confirmed_receipt'
  | 'device_issue'
  | 'time_window_exception'
  | 'supervisor_approval'
  | 'other';

// ─── Safety & Incidents (Phase 10C) ─────────────────────────

export type IncidentType =
  | 'sos'
  | 'accident'
  | 'vehicle_breakdown'
  | 'theft'
  | 'safety_hazard'
  | 'medical_emergency'
  | 'road_rage'
  | 'other';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'reported' | 'acknowledged' | 'responding' | 'resolved' | 'closed';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  is_primary: boolean;
}

export interface SafetyIncident {
  id: string;
  driver_id: string;
  trip_id?: string;
  incident_type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  description: string;
  lat?: number;
  lng?: number;
  accuracy_m?: number;
  address_snapshot?: string;
  photo_ids: string[];
  reported_at: string;
  acknowledged_at?: string;
  resolved_at?: string;
  supervisor_notes?: string;
  emergency_services_called: boolean;
  vehicle_registration?: string;
}

export interface SOSAlert {
  id: string;
  driver_id: string;
  driver_name: string;
  driver_phone: string;
  trip_id?: string;
  lat: number;
  lng: number;
  accuracy_m: number;
  triggered_at: string;
  cancelled_at?: string;
  is_cancelled: boolean;
}

// ─── Shift & Attendance (Phase 10D) ─────────────────────────

export type ShiftStatus = 'not_started' | 'active' | 'on_break' | 'on_lunch' | 'ended';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave';
export type BreakType = 'short_break' | 'lunch';

export interface BreakRecord {
  id: string;
  shift_id: string;
  break_type: BreakType;
  started_at: string;
  ended_at?: string;
  duration_minutes?: number;
}

export interface ShiftRecord {
  id: string;
  driver_id: string;
  shift_date: string;           // YYYY-MM-DD
  scheduled_start: string;      // ISO
  scheduled_end: string;        // ISO
  actual_start?: string;        // ISO
  actual_end?: string;          // ISO
  status: ShiftStatus;
  breaks: BreakRecord[];
  working_minutes: number;
  break_minutes: number;
  overtime_minutes: number;
  idle_minutes: number;
  attendance_status: AttendanceStatus;
  late_by_minutes: number;
  trip_id?: string;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  driver_id: string;
  date: string;
  status: AttendanceStatus;
  shift_id?: string;
  clock_in?: string;
  clock_out?: string;
  working_hours: number;
  overtime_hours: number;
  notes?: string;
}

export interface WorkingHoursSummary {
  week_start: string;
  week_end: string;
  total_working_hours: number;
  total_overtime_hours: number;
  total_break_minutes: number;
  days_present: number;
  days_absent: number;
  days_late: number;
  daily: AttendanceRecord[];
}

// ─── Reverse Logistics (Phase 10E) ───────────────────────────

export type ReturnStatus =
  | 'requested'
  | 'approved'
  | 'rejected_request'
  | 'pickup_scheduled'
  | 'pickup_failed'
  | 'picked_up'
  | 'in_transit'
  | 'hub_received'
  | 'verified'
  | 'completed';

export type ReturnType = 'return' | 'exchange';

export type ReturnReason =
  | 'product_issue'
  | 'wrong_item_delivered'
  | 'damaged_in_transit'
  | 'customer_changed_mind'
  | 'delayed_delivery'
  | 'missing_item'
  | 'other';

export type PickupFailureReason =
  | 'customer_unavailable'
  | 'missed_pickup'
  | 'partial_pickup'
  | 'customer_refused'
  | 'other';

export type ReconciliationDecision = 'refund' | 'replacement' | 'rejection';

export type ReturnPhotoStage = 'pickup_proof' | 'item_condition' | 'hub_receipt' | 'hub_verification';

export interface ReturnPhoto {
  id: string;
  return_id: string;
  stage: ReturnPhotoStage;
  photo_id: string;
  cdn_url?: string;
  captured_by: string;
  captured_at: string;
  lat?: number;
  lng?: number;
}

export interface ReturnRequest {
  id: string;
  original_order_id: string;
  original_tracking_number: string;
  return_type: ReturnType;
  status: ReturnStatus;
  reason: ReturnReason;
  sub_reason?: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_lat?: number;
  customer_lng?: number;
  items: ReturnItem[];
  photos: ReturnPhoto[];
  assigned_driver_id?: string;
  assigned_driver_name?: string;
  requested_at: string;
  approved_at?: string;
  pickup_scheduled_at?: string;
  picked_up_at?: string;
  hub_received_at?: string;
  verified_at?: string;
  completed_at?: string;
  pickup_failure_reason?: PickupFailureReason;
  pickup_failure_notes?: string;
  hub_notes?: string;
  reconciliation?: ReconciliationRecord;
}

export interface ReturnItem {
  barcode: string;
  description: string;
  quantity: number;
  condition?: 'good' | 'damaged' | 'missing';
}

export interface ReconciliationRecord {
  id: string;
  return_id: string;
  decision: ReconciliationDecision;
  condition_at_hub: 'good' | 'damaged' | 'wrong_item' | 'missing';
  mismatch_notes?: string;
  refund_amount?: number;
  replacement_order_id?: string;
  verified_by: string;
  verified_at: string;
}

export interface Package {
  barcode: string;
  description?: string;
  weight_kg?: number;
  is_fragile: boolean;
  is_hazardous: boolean;
}

export type PaymentType = 'prepaid' | 'cod' | 'digital';
export type OrderStatus =
  | 'created'
  | 'at_hub'
  | 'out_for_delivery'
  | 'delivered'
  | 'attempted'
  | 'exception'
  | 'returned_to_hub'
  | 'cancelled';

// ─── Trips ───────────────────────────────────────────────────
export interface Trip {
  id: string;
  route: Route;
  driver: { id: string; name: string; employee_id: string };
  vehicle: { id: string; registration_number: string; vehicle_type: string };
  status: TripStatus;
  started_at?: string;
  completed_at?: string;
  stops_completed: number;
  stops_total: number;
  total_km?: number;
}

export interface Route {
  id: string;
  code: string;
  route_date: string;
  total_stops: number;
}

export interface RouteStop {
  sequence_number: number;
  order_id: string;
  tracking_number: string;
  customer_name: string;
  address: string;
  lat?: number;
  lng?: number;
  payment_type: PaymentType;
  cod_amount: number;
  status: StopStatus;
  estimated_arrival?: string;
  actual_arrival?: string;
}

export type TripStatus = 'assigned' | 'started' | 'completed' | 'abandoned';
export type StopStatus = 'pending' | 'delivered' | 'attempted' | 'exception';

// ─── Delivery ────────────────────────────────────────────────
export interface DeliveryAttempt {
  id: string;
  order_id: string;
  trip_id: string;
  driver_id: string;
  attempt_number: number;
  status?: 'success' | 'failed' | 'partial';
  lat?: number;
  lng?: number;
  accuracy_m?: number;
  attempted_at: string;
}

export interface PODRecord {
  id: string;
  delivery_attempt_id: string;
  order_id: string;
  pod_type: PODType;
  recipient_name?: string;
  recipient_relation?: string;
  otp_request_id?: string;
  signature_data?: string;
  photo_id?: string;
  lat?: number;
  lng?: number;
  accuracy_m?: number;
  created_at: string;
}

export type PODType = 'photo' | 'signature' | 'otp';

// ─── GPS ─────────────────────────────────────────────────────
export interface GPSPoint {
  lat: number;
  lng: number;
  accuracy_m: number;
  speed_kmh: number;
  bearing_deg: number;
  altitude_m?: number;
  battery_pct?: number;
  network_type?: string;
  is_mocked: boolean;
  recorded_at: string;
}

// ─── OTP ─────────────────────────────────────────────────────
export interface OTPRequest {
  otp_request_id: string;
  expires_at: string;
  customer_phone_masked: string;
}

// ─── Photos ──────────────────────────────────────────────────
export interface PhotoUploadRequest {
  entity_type: string;
  entity_id: string;
  photo_type: PhotoType;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
}

export interface PhotoUploadResponse {
  photo_id: string;
  upload_url: string;
  upload_expires_at: string;
  cdn_url: string;
}

export type PhotoType =
  | 'pod_delivery'
  | 'pod_exception'
  | 'cash_collection'
  | 'vehicle_pre'
  | 'vehicle_post'
  | 'damage_evidence';

// ─── Cash ────────────────────────────────────────────────────
export interface CashCollection {
  id: string;
  order_id: string;
  delivery_attempt_id: string;
  amount_due: number;
  amount_tendered: number;
  change_returned: number;
  currency: string;
  is_reconciled: boolean;
  collected_at: string;
}

// ─── Exceptions ──────────────────────────────────────────────
export interface DeliveryException {
  id: string;
  order_id: string;
  delivery_attempt_id?: string;
  trip_id: string;
  exception_type: ExceptionType;
  status: ExceptionStatus;
  notes?: string;
  supervisor_notified: boolean;
  reschedule_date?: string;
  return_required: boolean;
  lat?: number;
  lng?: number;
  photo_id?: string;
  created_at: string;
}

export type ExceptionType =
  | 'customer_not_home'
  | 'access_issue'
  | 'wrong_address'
  | 'damaged_package'
  | 'safety_hazard'
  | 'customer_refused'
  | 'other';

export type ExceptionStatus = 'open' | 'escalated' | 'resolved' | 'closed';

// ─── Reconciliation ──────────────────────────────────────────
export interface EODReconciliation {
  id: string;
  trip_id: string;
  driver_id: string;
  reconciliation_date: string;
  orders_assigned: number;
  orders_delivered: number;
  orders_attempted: number;
  orders_returned: number;
  cash_expected: number;
  cash_collected: number;
  cash_variance: number;
  pod_compliance_pct: number;
  km_driven?: number;
  status: ReconStatus;
  submitted_at?: string;
  line_items: ReconLineItem[];
}

export interface ReconLineItem {
  order_id: string;
  tracking_number: string;
  line_type: string;
  expected_amount: number;
  actual_amount: number;
  variance: number;
}

export type ReconStatus = 'draft' | 'submitted' | 'approved' | 'disputed';

// ─── Sync ────────────────────────────────────────────────────
export type SyncActionType =
  | 'TRIP_START'
  | 'TRIP_COMPLETE'
  | 'DELIVERY_ATTEMPT'
  | 'CASH_COLLECTION'
  | 'POD_RECORD'
  | 'PHOTO_CONFIRM'
  | 'EXCEPTION'
  | 'GPS_BATCH';

export interface SyncAction {
  local_id: string;
  type: SyncActionType;
  queued_at: string;
  payload: Record<string, unknown>;
  retries: number;
  last_error?: string;
}

// ─── Navigation ──────────────────────────────────────────────
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  RouteTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};

export type MainStackParamList = {
  Dashboard: undefined;
  TodaysRoute: undefined;
  AssignedOrders: undefined;
  OrderDetails: { orderId: string; trackingNumber?: string };
  CustomerPreferences: { orderId: string };
  DeliveryValidation: { orderId: string; deliveryAttemptId: string };
  SupervisorOverride: { orderId: string; deliveryAttemptId: string; validationId: string; failedChecks: string[] };
  SOSScreen: undefined;
  IncidentReport: { incidentType?: IncidentType };
  EmergencyContacts: undefined;
  SupervisorIncidentDashboard: undefined;
  ShiftClock: undefined;
  AttendanceHistory: undefined;
  ShiftSummary: { shiftId: string };
  ReturnsList: undefined;
  ReturnDetail: { returnId: string };
  ReturnPickup: { returnId: string };
  ReturnVerification: { returnId: string };
  CreateReturn: { orderId: string; trackingNumber: string; customerName: string; customerPhone: string; customerAddress: string };
  OTPDelivery: { orderId: string; deliveryAttemptId: string };
  PODCapture: { orderId: string; deliveryAttemptId: string };
  PhotoCapture: {
    entityType: string;
    entityId: string;
    photoType: PhotoType;
    onCapture: (photoId: string, cdnUrl: string) => void;
  };
  CashCollection: { orderId: string; deliveryAttemptId: string; codAmount: number };
  ExceptionManagement: { orderId: string; tripId: string; deliveryAttemptId?: string };
  EODReconciliation: { tripId: string };
  RiderDashboard: undefined;
  Earnings: undefined;
  Incentives: undefined;
  Ratings: undefined;
  TrainingDocuments: undefined;
};

// ─── Phase 10F – Rider Intelligence ──────────────────────────

export type EarningCategory = 'delivery' | 'return_pickup' | 'incentive' | 'penalty' | 'bonus' | 'adjustment';
export type PayoutCycle = 'daily' | 'weekly' | 'monthly';
export type PayoutStatus = 'pending' | 'processing' | 'paid' | 'on_hold';
export type IncentiveRuleType = 'on_time_bonus' | 'return_pickup_bonus' | 'streak_reward' | 'perfect_day' | 'top_performer';
export type PenaltyType = 'missed_pickup' | 'late_delivery' | 'pod_missing' | 'customer_complaint';
export type BadgeId =
  | 'first_delivery' | 'delivery_10' | 'delivery_50' | 'delivery_100' | 'delivery_500'
  | 'streak_3' | 'streak_7' | 'streak_30'
  | 'perfect_rating' | 'five_star_week'
  | 'top_earner' | 'return_champion' | 'speed_demon' | 'veteran';
export type TrainingStatus = 'not_started' | 'in_progress' | 'completed';
export type DocumentStatus = 'not_uploaded' | 'pending_verification' | 'verified' | 'expired' | 'rejected';
export type DocumentType = 'driving_license' | 'national_id' | 'vehicle_rc' | 'insurance' | 'police_clearance' | 'medical_certificate';

export interface EarningEntry {
  id: string;
  rider_id: string;
  category: EarningCategory;
  amount: number;
  description: string;
  order_id?: string;
  return_id?: string;
  rule_id?: string;
  created_at: string;
}

export interface PayoutSummary {
  cycle: PayoutCycle;
  period_start: string;
  period_end: string;
  total_earnings: number;
  total_deliveries: number;
  total_returns: number;
  total_incentives: number;
  total_penalties: number;
  net_payout: number;
  status: PayoutStatus;
  paid_at?: string;
}

export interface IncentiveRule {
  id: string;
  type: IncentiveRuleType;
  name: string;
  description: string;
  amount: number;
  condition_key: string;
  condition_value: number;
  is_active: boolean;
}

export interface IncentiveEvent {
  id: string;
  rider_id: string;
  rule_id: string;
  rule_name: string;
  amount: number;
  triggered_at: string;
  context?: string;
}

export interface PenaltyEvent {
  id: string;
  rider_id: string;
  type: PenaltyType;
  amount: number;
  reason: string;
  order_id?: string;
  applied_at: string;
  disputed: boolean;
}

export interface RatingEntry {
  id: string;
  rider_id: string;
  order_id?: string;
  return_id?: string;
  stars: 1 | 2 | 3 | 4 | 5;
  source: 'customer' | 'hub' | 'ops';
  comment?: string;
  created_at: string;
  is_anomaly: boolean;
}

export interface RiderRating {
  overall: number;
  customer_avg: number;
  hub_avg: number;
  total_ratings: number;
  recent_30d_avg: number;
  distribution: { stars: number; count: number }[];
}

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
  category: 'delivery' | 'streak' | 'rating' | 'earnings' | 'special';
  threshold?: number;
}

export interface RiderBadge {
  badge_id: BadgeId;
  earned_at: string;
  context?: string;
}

export interface TrainingModule {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  category: 'onboarding' | 'safety' | 'customer_service' | 'returns' | 'compliance';
  is_mandatory: boolean;
  order: number;
}

export interface TrainingProgress {
  module_id: string;
  status: TrainingStatus;
  started_at?: string;
  completed_at?: string;
  score?: number;
}

export interface RiderDocument {
  id: string;
  rider_id: string;
  type: DocumentType;
  status: DocumentStatus;
  file_name?: string;
  cdn_url?: string;
  uploaded_at?: string;
  verified_at?: string;
  expires_at?: string;
  rejection_reason?: string;
}

export interface RiderStats {
  rider_id: string;
  today_deliveries: number;
  today_returns: number;
  today_earnings: number;
  week_deliveries: number;
  week_earnings: number;
  month_deliveries: number;
  month_earnings: number;
  current_streak_days: number;
  delivery_success_rate: number;
  on_time_rate: number;
  performance_score: number;
  rank_in_hub?: number;
  total_riders_in_hub?: number;
}
