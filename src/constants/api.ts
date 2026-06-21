export const API_BASE_URL = 'https://api.routesphere.io/api/v1';

export const ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  CHANGE_PIN: '/auth/change-pin',
  BIOMETRIC_ENROLL: '/auth/biometric/enroll',

  // Orders
  ORDERS: '/orders',
  ORDER_BY_ID: (id: string) => `/orders/${id}`,
  ORDER_BARCODE: (barcode: string) => `/orders/barcode/${barcode}`,
  ORDER_STATUS_HISTORY: (id: string) => `/orders/${id}/status-history`,
  UPDATE_ORDER_STATUS: (id: string) => `/orders/${id}/status`,

  // Trips
  TRIPS: '/trips',
  TRIP_BY_ID: (id: string) => `/trips/${id}`,
  TRIP_STOPS: (id: string) => `/trips/${id}/stops`,
  TRIP_START: (id: string) => `/trips/${id}/start`,
  TRIP_COMPLETE: (id: string) => `/trips/${id}/complete`,
  TRIP_EVENTS: (id: string) => `/trips/${id}/events`,

  // GPS
  GPS_TRACK: '/gps/track',
  GPS_TRIP_TRACK: (tripId: string) => `/gps/trips/${tripId}`,
  GPS_LAST_KNOWN: (driverId: string) => `/gps/drivers/${driverId}/last-known`,

  // OTP
  OTP_GENERATE: '/otp/generate',
  OTP_VERIFY: '/otp/verify',
  OTP_RESEND: '/otp/resend',

  // POD
  POD_CREATE: '/pod',
  POD_BY_ATTEMPT: (attemptId: string) => `/pod/delivery-attempts/${attemptId}`,
  POD_BY_ORDER: (orderId: string) => `/pod/orders/${orderId}`,

  // Photos
  PHOTO_UPLOAD_URL: '/photos/upload-url',
  PHOTO_CONFIRM: (photoId: string) => `/photos/${photoId}/confirm`,
  PHOTO_BY_ID: (photoId: string) => `/photos/${photoId}`,
  PHOTOS_BY_ENTITY: (entityType: string, entityId: string) => `/photos/${entityType}/${entityId}`,

  // Cash
  CASH_CREATE: '/cash',
  CASH_BY_ID: (id: string) => `/cash/${id}`,
  CASH_TRIP_SUMMARY: (tripId: string) => `/cash/trips/${tripId}/summary`,
  CASH_BY_ORDER: (orderId: string) => `/cash/orders/${orderId}`,

  // Exceptions
  EXCEPTION_CREATE: '/exceptions',
  EXCEPTIONS: '/exceptions',
  EXCEPTION_BY_ID: (id: string) => `/exceptions/${id}`,
  EXCEPTION_RESOLVE: (id: string) => `/exceptions/${id}/resolve`,
  EXCEPTION_ESCALATE: (id: string) => `/exceptions/${id}/escalate`,

  // Reconciliation
  RECONCILIATION_CREATE: '/reconciliation',
  RECONCILIATION_BY_ID: (id: string) => `/reconciliation/${id}`,
  RECONCILIATION_BY_TRIP: (tripId: string) => `/reconciliation/trips/${tripId}`,
  RECONCILIATION_SUBMIT: (id: string) => `/reconciliation/${id}/submit`,
  RECONCILIATION_APPROVE: (id: string) => `/reconciliation/${id}/approve`,
  RECONCILIATION_DISPUTE: (id: string) => `/reconciliation/${id}/dispute`,

  // Admin
  ADMIN_USERS: '/admin/users',
  ADMIN_USER: (id: string) => `/admin/users/${id}`,
  ADMIN_HUBS: '/admin/hubs',
  ADMIN_HUB: (id: string) => `/admin/hubs/${id}`,
  ADMIN_VEHICLES: '/admin/vehicles',
  ADMIN_VEHICLE: (id: string) => `/admin/vehicles/${id}`,
  ADMIN_ROUTES: '/admin/routes',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_AUDIT_LOG: '/admin/audit-log',

  // Sync (offline batch)
  SYNC: '/sync',

  // Delivery Validation (Phase 10B)
  VALIDATION_SUBMIT: '/validation',
  VALIDATION_OVERRIDE: '/validation/override',
  VALIDATION_BY_ATTEMPT: (attemptId: string) => `/validation/attempts/${attemptId}`,
  GEOFENCE_ENTRY: '/geofence/entry',

  // Customer Experience (Phase 10A)
  CUSTOMER_PREFERENCES: (phone: string) => `/customers/${encodeURIComponent(phone)}/preferences`,
  CUSTOMER_NOTIFY: '/customers/notify',
  CUSTOMER_NOTIFICATIONS: (orderId: string) => `/customers/notifications/order/${orderId}`,
  // Safety & Incidents (Phase 10C)
  SOS_TRIGGER: '/safety/sos',
  SOS_CANCEL: (id: string) => `/safety/sos/${id}/cancel`,
  INCIDENT_REPORT: '/safety/incidents',
  INCIDENT_BY_ID: (id: string) => `/safety/incidents/${id}`,
  INCIDENTS_BY_DRIVER: (driverId: string) => `/safety/incidents/driver/${driverId}`,
  INCIDENTS_ALL: '/safety/incidents/supervisor',
  EMERGENCY_CONTACTS: '/safety/emergency-contacts',
  EMERGENCY_CONTACT_BY_ID: (id: string) => `/safety/emergency-contacts/${id}`,
  // Shift & Attendance (Phase 10D)
  SHIFT_START: '/shifts/start',
  SHIFT_END: (id: string) => `/shifts/${id}/end`,
  SHIFT_BREAK_START: (id: string) => `/shifts/${id}/break/start`,
  SHIFT_BREAK_END: (id: string) => `/shifts/${id}/break/end`,
  SHIFT_CURRENT: (driverId: string) => `/shifts/driver/${driverId}/current`,
  SHIFT_BY_ID: (id: string) => `/shifts/${id}`,
  SHIFTS_BY_DRIVER: (driverId: string) => `/shifts/driver/${driverId}`,
  ATTENDANCE_MARK: '/attendance',
  ATTENDANCE_BY_DRIVER: (driverId: string) => `/attendance/driver/${driverId}`,
  ATTENDANCE_WEEKLY: (driverId: string) => `/attendance/driver/${driverId}/weekly`,
  // Reverse Logistics (Phase 10E)
  RETURNS_LIST: '/returns',
  RETURNS_BY_DRIVER: (driverId: string) => `/returns/driver/${driverId}`,
  RETURN_BY_ID: (id: string) => `/returns/${id}`,
  RETURN_CREATE: '/returns',
  RETURN_APPROVE: (id: string) => `/returns/${id}/approve`,
  RETURN_REJECT: (id: string) => `/returns/${id}/reject`,
  RETURN_PICKUP_CONFIRM: (id: string) => `/returns/${id}/pickup`,
  RETURN_PICKUP_FAIL: (id: string) => `/returns/${id}/pickup/fail`,
  RETURN_HUB_RECEIVE: (id: string) => `/returns/${id}/hub-receive`,
  RETURN_RECONCILE: (id: string) => `/returns/${id}/reconcile`,
  RETURN_PHOTOS: (id: string) => `/returns/${id}/photos`,
  RETURN_PHOTO_UPLOAD: (id: string) => `/returns/${id}/photos`,
};

// Timing constants
export const TOKEN_EXPIRY_BUFFER_SEC = 300;
export const GPS_BATCH_INTERVAL_MS = 30_000;
export const GPS_FLUSH_INTERVAL_MS = 300_000;
export const MAX_GPS_BATCH_SIZE = 100;
export const OTP_MAX_ATTEMPTS = 3;
export const PIN_MAX_ATTEMPTS = 5;
export const SYNC_RETRY_MAX = 5;
