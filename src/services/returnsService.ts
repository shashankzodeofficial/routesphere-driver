import type {
  ReturnRequest, ReturnPhoto, ReturnPhotoStage, ReconciliationDecision,
  ReturnReason, ReturnType, PickupFailureReason, ReconciliationRecord, ReturnItem,
} from '../types';

export const RETURN_REASON_LABELS: Record<string, string> = {
  product_issue:         'Product Issue',
  wrong_item_delivered:  'Wrong Item Delivered',
  damaged_in_transit:    'Damaged in Transit',
  customer_changed_mind: 'Customer Changed Mind',
  delayed_delivery:      'Delayed Delivery',
  missing_item:          'Missing Item',
  other:                 'Other',
};

export const PICKUP_FAIL_LABELS: Record<string, string> = {
  customer_unavailable: 'Customer Unavailable',
  missed_pickup:        'Missed Pickup',
  partial_pickup:       'Partial Pickup',
  customer_refused:     'Customer Refused',
  other:                'Other',
};

// ─── Mock dataset ──────────────────────────────────────────────

const MOCK_RETURNS: ReturnRequest[] = [
  {
    id: 'RET-001',
    original_order_id: 'ORD-001',
    original_tracking_number: 'RS20240001',
    return_type: 'return',
    status: 'pickup_scheduled',
    reason: 'damaged_in_transit',
    sub_reason: 'Screen cracked on delivery',
    customer_name: 'Rahul Sharma',
    customer_phone: '9876543210',
    customer_address: '42, MG Road, Bengaluru',
    customer_lat: 12.9758,
    customer_lng: 77.6001,
    items: [
      { barcode: 'ITEM-A001', description: 'Wireless Headphones', quantity: 1 },
    ],
    photos: [],
    assigned_driver_id: 'DRV-001',
    assigned_driver_name: 'Arjun Mehta',
    requested_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    approved_at: new Date(Date.now() - 1 * 3600000).toISOString(),
    pickup_scheduled_at: new Date().toISOString(),
  },
  {
    id: 'RET-002',
    original_order_id: 'ORD-002',
    original_tracking_number: 'RS20240002',
    return_type: 'exchange',
    status: 'hub_received',
    reason: 'wrong_item_delivered',
    customer_name: 'Priya Patel',
    customer_phone: '9123456789',
    customer_address: '15, Koramangala 4th Block, Bengaluru',
    customer_lat: 12.9340,
    customer_lng: 77.6101,
    items: [
      { barcode: 'ITEM-B001', description: 'Blue Sneakers Size 8', quantity: 1, condition: 'good' },
    ],
    photos: [
      { id: 'PH-001', return_id: 'RET-002', stage: 'pickup_proof', photo_id: 'PHO-001', captured_by: 'DRV-001', captured_at: new Date(Date.now() - 90 * 60000).toISOString(), lat: 12.9340, lng: 77.6101 },
      { id: 'PH-002', return_id: 'RET-002', stage: 'item_condition', photo_id: 'PHO-002', captured_by: 'DRV-001', captured_at: new Date(Date.now() - 85 * 60000).toISOString() },
    ],
    assigned_driver_id: 'DRV-001',
    requested_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    approved_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    pickup_scheduled_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    picked_up_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    hub_received_at: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'RET-003',
    original_order_id: 'ORD-003',
    original_tracking_number: 'RS20240003',
    return_type: 'return',
    status: 'completed',
    reason: 'customer_changed_mind',
    customer_name: 'Vikram Singh',
    customer_phone: '9988776655',
    customer_address: '78, Indiranagar 100ft Road, Bengaluru',
    items: [
      { barcode: 'ITEM-C001', description: 'Cotton T-Shirt (L)', quantity: 2, condition: 'good' },
    ],
    photos: [
      { id: 'PH-003', return_id: 'RET-003', stage: 'pickup_proof', photo_id: 'PHO-003', captured_by: 'DRV-001', captured_at: new Date(Date.now() - 6 * 3600000).toISOString() },
      { id: 'PH-004', return_id: 'RET-003', stage: 'hub_verification', photo_id: 'PHO-004', captured_by: 'HUB-001', captured_at: new Date(Date.now() - 3 * 3600000).toISOString() },
    ],
    assigned_driver_id: 'DRV-001',
    requested_at: new Date(Date.now() - 24 * 3600000).toISOString(),
    approved_at: new Date(Date.now() - 23 * 3600000).toISOString(),
    picked_up_at: new Date(Date.now() - 20 * 3600000).toISOString(),
    hub_received_at: new Date(Date.now() - 8 * 3600000).toISOString(),
    verified_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    completed_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    reconciliation: {
      id: 'REC-001',
      return_id: 'RET-003',
      decision: 'refund',
      condition_at_hub: 'good',
      refund_amount: 849,
      verified_by: 'HUB-001',
      verified_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    },
  },
  {
    id: 'RET-004',
    original_order_id: 'ORD-004',
    original_tracking_number: 'RS20240004',
    return_type: 'return',
    status: 'pickup_failed',
    reason: 'product_issue',
    customer_name: 'Ananya Krishnan',
    customer_phone: '9012345678',
    customer_address: '33, HSR Layout Sector 1, Bengaluru',
    items: [{ barcode: 'ITEM-D001', description: 'Electric Kettle', quantity: 1 }],
    photos: [],
    assigned_driver_id: 'DRV-001',
    requested_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    approved_at: new Date(Date.now() - 2.5 * 3600000).toISOString(),
    pickup_failure_reason: 'customer_unavailable',
    pickup_failure_notes: 'Customer not at home. Door locked. Attempted twice.',
  },
];

let mockReturns = [...MOCK_RETURNS];

export async function getAssignedReturns(_driverId: string): Promise<ReturnRequest[]> {
  await new Promise(r => setTimeout(r, 500));
  return [...mockReturns];
}

export async function getReturnById(id: string): Promise<ReturnRequest | null> {
  await new Promise(r => setTimeout(r, 300));
  return mockReturns.find(r => r.id === id) ?? null;
}

export async function createReturn(params: {
  originalOrderId: string; originalTrackingNumber: string;
  returnType: ReturnType; reason: ReturnReason; subReason?: string;
  customerName: string; customerPhone: string; customerAddress: string;
  items: ReturnItem[];
}): Promise<ReturnRequest> {
  await new Promise(r => setTimeout(r, 600));
  const ret: ReturnRequest = {
    id: `RET-${Date.now()}`,
    original_order_id: params.originalOrderId,
    original_tracking_number: params.originalTrackingNumber,
    return_type: params.returnType,
    status: 'requested',
    reason: params.reason,
    sub_reason: params.subReason,
    customer_name: params.customerName,
    customer_phone: params.customerPhone,
    customer_address: params.customerAddress,
    items: params.items,
    photos: [],
    requested_at: new Date().toISOString(),
  };
  mockReturns = [ret, ...mockReturns];
  return ret;
}

export async function confirmPickup(ret: ReturnRequest, driverId: string): Promise<ReturnRequest> {
  await new Promise(r => setTimeout(r, 500));
  const updated = { ...ret, status: 'picked_up' as const, picked_up_at: new Date().toISOString(), assigned_driver_id: driverId };
  mockReturns = mockReturns.map(r => r.id === ret.id ? updated : r);
  return updated;
}

export async function failPickup(ret: ReturnRequest, reason: PickupFailureReason, notes: string): Promise<ReturnRequest> {
  await new Promise(r => setTimeout(r, 400));
  const updated = { ...ret, status: 'pickup_failed' as const, pickup_failure_reason: reason, pickup_failure_notes: notes };
  mockReturns = mockReturns.map(r => r.id === ret.id ? updated : r);
  return updated;
}

export async function hubReceive(ret: ReturnRequest, _verifiedBy: string): Promise<ReturnRequest> {
  await new Promise(r => setTimeout(r, 400));
  const updated = { ...ret, status: 'hub_received' as const, hub_received_at: new Date().toISOString() };
  mockReturns = mockReturns.map(r => r.id === ret.id ? updated : r);
  return updated;
}

export async function reconcile(ret: ReturnRequest, params: {
  decision: ReconciliationDecision;
  conditionAtHub: ReconciliationRecord['condition_at_hub'];
  mismatchNotes?: string;
  refundAmount?: number;
  verifiedBy: string;
}): Promise<ReturnRequest> {
  await new Promise(r => setTimeout(r, 700));
  const rec: ReconciliationRecord = {
    id: `REC-${Date.now()}`,
    return_id: ret.id,
    decision: params.decision,
    condition_at_hub: params.conditionAtHub,
    mismatch_notes: params.mismatchNotes,
    refund_amount: params.refundAmount,
    verified_by: params.verifiedBy,
    verified_at: new Date().toISOString(),
  };
  const updated = { ...ret, status: 'completed' as const, verified_at: rec.verified_at, completed_at: rec.verified_at, reconciliation: rec };
  mockReturns = mockReturns.map(r => r.id === ret.id ? updated : r);
  return updated;
}

export async function addReturnPhoto(_returnId: string, params: {
  stage: ReturnPhotoStage; photoId: string; cdnUrl?: string; capturedBy: string;
}): Promise<ReturnPhoto> {
  const photo: ReturnPhoto = {
    id: `PH-${Date.now()}`,
    return_id: _returnId,
    stage: params.stage,
    photo_id: params.photoId,
    cdn_url: params.cdnUrl,
    captured_by: params.capturedBy,
    captured_at: new Date().toISOString(),
  };
  mockReturns = mockReturns.map(r =>
    r.id === _returnId ? { ...r, photos: [...r.photos, photo] } : r,
  );
  return photo;
}
