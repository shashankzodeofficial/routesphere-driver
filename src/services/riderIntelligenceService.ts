import type {
  RiderStats, EarningEntry, PayoutSummary, IncentiveRule, IncentiveEvent,
  PenaltyEvent, RatingEntry, RiderRating, BadgeDefinition, RiderBadge,
  TrainingModule, TrainingProgress, RiderDocument, EarningCategory,
} from '../types';

// ─── Badge definitions ────────────────────────────────────────

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  { id: 'first_delivery',    name: 'First Mile',         icon: '🚀', category: 'delivery', description: 'Completed your first delivery', threshold: 1 },
  { id: 'delivery_10',       name: 'Getting Started',    icon: '📦', category: 'delivery', description: '10 deliveries completed', threshold: 10 },
  { id: 'delivery_50',       name: 'Reliable Rider',     icon: '⭐', category: 'delivery', description: '50 deliveries completed', threshold: 50 },
  { id: 'delivery_100',      name: 'Century Club',       icon: '💯', category: 'delivery', description: '100 deliveries completed', threshold: 100 },
  { id: 'delivery_500',      name: 'Elite Courier',      icon: '🏆', category: 'delivery', description: '500 deliveries completed', threshold: 500 },
  { id: 'streak_3',          name: '3-Day Streak',       icon: '🔥', category: 'streak',   description: '3 consecutive working days', threshold: 3 },
  { id: 'streak_7',          name: 'Week Warrior',       icon: '⚡', category: 'streak',   description: '7 consecutive working days', threshold: 7 },
  { id: 'streak_30',         name: 'Iron Rider',         icon: '🦾', category: 'streak',   description: '30 consecutive working days', threshold: 30 },
  { id: 'perfect_rating',    name: 'Perfect Score',      icon: '🌟', category: 'rating',   description: '5.0 average rating this week' },
  { id: 'five_star_week',    name: '5-Star Week',        icon: '✨', category: 'rating',   description: 'All 5-star ratings in a week' },
  { id: 'top_earner',        name: 'Top Earner',         icon: '💰', category: 'earnings', description: 'Highest earner in hub this week' },
  { id: 'return_champion',   name: 'Return Champion',    icon: '↩',  category: 'special',  description: '20+ returns completed this month' },
  { id: 'speed_demon',       name: 'Speed Demon',        icon: '⚡', category: 'special',  description: '95%+ on-time rate for 2 weeks' },
  { id: 'veteran',           name: 'Veteran',            icon: '🎖', category: 'special',  description: '6 months active on platform' },
];

// ─── Mock data ────────────────────────────────────────────────

const MOCK_STATS: RiderStats = {
  rider_id: 'DRV-001',
  today_deliveries: 8,
  today_returns: 2,
  today_earnings: 640,
  week_deliveries: 38,
  week_earnings: 3040,
  month_deliveries: 142,
  month_earnings: 11360,
  current_streak_days: 7,
  delivery_success_rate: 94.3,
  on_time_rate: 91.2,
  performance_score: 87,
  rank_in_hub: 4,
  total_riders_in_hub: 22,
};

const now = Date.now();
const h = (n: number) => new Date(now - n * 3600000).toISOString();
const d = (n: number) => new Date(now - n * 86400000).toISOString();

const MOCK_EARNINGS: EarningEntry[] = [
  { id: 'E001', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-001 delivered',       order_id: 'ORD-001', created_at: h(1) },
  { id: 'E002', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-002 delivered',       order_id: 'ORD-002', created_at: h(2) },
  { id: 'E003', rider_id: 'DRV-001', category: 'incentive',     amount: 100, description: 'On-time bonus: 5 on-time runs', rule_id: 'R001',     created_at: h(2) },
  { id: 'E004', rider_id: 'DRV-001', category: 'return_pickup', amount: 80,  description: 'Return RET-001 picked up',      return_id: 'RET-001',created_at: h(3) },
  { id: 'E005', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-003 delivered',       order_id: 'ORD-003', created_at: h(4) },
  { id: 'E006', rider_id: 'DRV-001', category: 'bonus',         amount: 200, description: 'Weekly streak bonus: 7 days',                        created_at: h(5) },
  { id: 'E007', rider_id: 'DRV-001', category: 'penalty',       amount: -50, description: 'Missed pickup penalty: RET-004',return_id: 'RET-004', created_at: h(6) },
  { id: 'E008', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-004 delivered',       order_id: 'ORD-004', created_at: h(7) },
  { id: 'E009', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-005 delivered',       order_id: 'ORD-005', created_at: d(1) },
  { id: 'E010', rider_id: 'DRV-001', category: 'incentive',     amount: 150, description: 'Perfect day bonus',             rule_id: 'R003',     created_at: d(1) },
  { id: 'E011', rider_id: 'DRV-001', category: 'delivery',      amount: 60,  description: 'Order ORD-006 delivered',       order_id: 'ORD-006', created_at: d(2) },
  { id: 'E012', rider_id: 'DRV-001', category: 'return_pickup', amount: 80,  description: 'Return RET-002 picked up',      return_id: 'RET-002',created_at: d(2) },
];

const MOCK_PAYOUT: PayoutSummary = {
  cycle: 'weekly',
  period_start: d(7),
  period_end: new Date().toISOString(),
  total_earnings: 3040,
  total_deliveries: 38,
  total_returns: 6,
  total_incentives: 450,
  total_penalties: 50,
  net_payout: 3040,
  status: 'pending',
};

const MOCK_INCENTIVE_RULES: IncentiveRule[] = [
  { id: 'R001', type: 'on_time_bonus',     name: 'On-Time Bonus',        description: '₹100 for every 5 on-time deliveries',  amount: 100, condition_key: 'on_time_count',   condition_value: 5,  is_active: true },
  { id: 'R002', type: 'return_pickup_bonus',name: 'Return Pickup Bonus', description: '₹80 per return pickup completed',       amount: 80,  condition_key: 'return_count',    condition_value: 1,  is_active: true },
  { id: 'R003', type: 'perfect_day',       name: 'Perfect Day',          description: '₹150 for 100% delivery rate in a day',  amount: 150, condition_key: 'daily_rate',      condition_value: 100,is_active: true },
  { id: 'R004', type: 'streak_reward',     name: '7-Day Streak',         description: '₹200 bonus for 7-day active streak',    amount: 200, condition_key: 'streak_days',     condition_value: 7,  is_active: true },
  { id: 'R005', type: 'top_performer',     name: 'Top Performer',        description: '₹500 weekly for hub rank #1',           amount: 500, condition_key: 'hub_rank',        condition_value: 1,  is_active: true },
];

const MOCK_INCENTIVE_EVENTS: IncentiveEvent[] = [
  { id: 'IE001', rider_id: 'DRV-001', rule_id: 'R001', rule_name: 'On-Time Bonus',     amount: 100, triggered_at: h(2),  context: '5 consecutive on-time deliveries' },
  { id: 'IE002', rider_id: 'DRV-001', rule_id: 'R003', rule_name: 'Perfect Day',        amount: 150, triggered_at: d(1),  context: '12/12 deliveries completed on time' },
  { id: 'IE003', rider_id: 'DRV-001', rule_id: 'R004', rule_name: '7-Day Streak',       amount: 200, triggered_at: h(5),  context: '7 consecutive active days' },
  { id: 'IE004', rider_id: 'DRV-001', rule_id: 'R002', rule_name: 'Return Pickup Bonus',amount: 80,  triggered_at: h(3),  context: 'RET-001 pickup confirmed' },
];

const MOCK_PENALTIES: PenaltyEvent[] = [
  { id: 'PE001', rider_id: 'DRV-001', type: 'missed_pickup', amount: 50,  reason: 'Failed to pickup RET-004 within scheduled window', return_id: 'RET-004', applied_at: h(6), disputed: false },
];

const MOCK_RATINGS: RatingEntry[] = [
  { id: 'RAT001', rider_id: 'DRV-001', order_id: 'ORD-001', stars: 5, source: 'customer', comment: 'Very fast and polite!', created_at: h(1),  is_anomaly: false },
  { id: 'RAT002', rider_id: 'DRV-001', order_id: 'ORD-002', stars: 4, source: 'customer', comment: 'Good delivery',         created_at: h(3),  is_anomaly: false },
  { id: 'RAT003', rider_id: 'DRV-001', order_id: 'ORD-003', stars: 5, source: 'customer',                                   created_at: h(5),  is_anomaly: false },
  { id: 'RAT004', rider_id: 'DRV-001',                       stars: 4, source: 'hub',      comment: 'Good pod compliance',   created_at: d(1),  is_anomaly: false },
  { id: 'RAT005', rider_id: 'DRV-001', order_id: 'ORD-005', stars: 5, source: 'customer',                                   created_at: d(1),  is_anomaly: false },
  { id: 'RAT006', rider_id: 'DRV-001',                       stars: 3, source: 'ops',      comment: 'Late pickup on RET-004',created_at: d(2),  is_anomaly: false },
  { id: 'RAT007', rider_id: 'DRV-001', order_id: 'ORD-006', stars: 5, source: 'customer',                                   created_at: d(2),  is_anomaly: false },
  { id: 'RAT008', rider_id: 'DRV-001', order_id: 'ORD-004', stars: 4, source: 'customer', comment: 'Helpful rider',         created_at: d(3),  is_anomaly: false },
];

const MOCK_RIDER_RATING: RiderRating = {
  overall: 4.4,
  customer_avg: 4.7,
  hub_avg: 4.0,
  total_ratings: 8,
  recent_30d_avg: 4.4,
  distribution: [
    { stars: 5, count: 5 },
    { stars: 4, count: 2 },
    { stars: 3, count: 1 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
};

const MOCK_BADGES: RiderBadge[] = [
  { badge_id: 'first_delivery', earned_at: d(30), context: 'First delivery completed' },
  { badge_id: 'delivery_10',    earned_at: d(25) },
  { badge_id: 'delivery_50',    earned_at: d(10) },
  { badge_id: 'delivery_100',   earned_at: d(5) },
  { badge_id: 'streak_3',       earned_at: d(8) },
  { badge_id: 'streak_7',       earned_at: h(5) },
  { badge_id: 'return_champion',earned_at: d(3), context: '22 returns this month' },
  { badge_id: 'perfect_rating', earned_at: d(1) },
];

const MOCK_TRAINING_MODULES: TrainingModule[] = [
  { id: 'TM001', title: 'Onboarding: Welcome to RouteSphere', description: 'Introduction to the platform, app walkthrough, and key policies.',       duration_minutes: 20, category: 'onboarding',        is_mandatory: true,  order: 1 },
  { id: 'TM002', title: 'Safe Riding Practices',              description: 'Traffic rules, protective gear, and road safety guidelines.',              duration_minutes: 30, category: 'safety',            is_mandatory: true,  order: 2 },
  { id: 'TM003', title: 'Customer Experience Excellence',     description: 'Best practices for delivery interactions and customer satisfaction.',      duration_minutes: 15, category: 'customer_service',  is_mandatory: true,  order: 3 },
  { id: 'TM004', title: 'Handling Returns & Exchanges',       description: 'Step-by-step guide to the reverse logistics pickup and return process.',   duration_minutes: 20, category: 'returns',           is_mandatory: false, order: 4 },
  { id: 'TM005', title: 'GDPR & Data Privacy',               description: 'How to handle customer data and privacy compliance requirements.',          duration_minutes: 10, category: 'compliance',        is_mandatory: true,  order: 5 },
  { id: 'TM006', title: 'Earnings & Incentives Guide',        description: 'Understanding your pay structure, incentives, and payout cycles.',         duration_minutes: 10, category: 'onboarding',        is_mandatory: false, order: 6 },
];

const MOCK_TRAINING_PROGRESS: TrainingProgress[] = [
  { module_id: 'TM001', status: 'completed', started_at: d(28), completed_at: d(27), score: 92 },
  { module_id: 'TM002', status: 'completed', started_at: d(26), completed_at: d(25), score: 88 },
  { module_id: 'TM003', status: 'completed', started_at: d(20), completed_at: d(19), score: 95 },
  { module_id: 'TM004', status: 'in_progress', started_at: d(3) },
  { module_id: 'TM005', status: 'not_started' },
  { module_id: 'TM006', status: 'not_started' },
];

const MOCK_DOCUMENTS: RiderDocument[] = [
  { id: 'DOC001', rider_id: 'DRV-001', type: 'driving_license',      status: 'verified',             file_name: 'license.jpg',         uploaded_at: d(60), verified_at: d(58), expires_at: new Date(now + 365 * 86400000).toISOString() },
  { id: 'DOC002', rider_id: 'DRV-001', type: 'national_id',          status: 'verified',             file_name: 'national_id.jpg',     uploaded_at: d(60), verified_at: d(58) },
  { id: 'DOC003', rider_id: 'DRV-001', type: 'vehicle_rc',           status: 'verified',             file_name: 'vehicle_rc.pdf',      uploaded_at: d(55), verified_at: d(53), expires_at: new Date(now + 180 * 86400000).toISOString() },
  { id: 'DOC004', rider_id: 'DRV-001', type: 'insurance',            status: 'pending_verification', file_name: 'insurance.pdf',       uploaded_at: d(1) },
  { id: 'DOC005', rider_id: 'DRV-001', type: 'police_clearance',     status: 'not_uploaded' },
  { id: 'DOC006', rider_id: 'DRV-001', type: 'medical_certificate',  status: 'expired',              file_name: 'medical.pdf',         uploaded_at: d(400), verified_at: d(395), expires_at: d(5) },
];

// ─── Service functions ────────────────────────────────────────

async function delay(ms = 400) { return new Promise(r => setTimeout(r, ms)); }

export async function getRiderStats(_riderId: string): Promise<RiderStats> {
  await delay(300);
  return { ...MOCK_STATS };
}

export async function getEarningsLedger(_riderId: string, _days = 7): Promise<EarningEntry[]> {
  await delay(400);
  return [...MOCK_EARNINGS];
}

export async function getPayoutSummary(_riderId: string): Promise<PayoutSummary> {
  await delay(300);
  return { ...MOCK_PAYOUT };
}

export async function getIncentiveRules(): Promise<IncentiveRule[]> {
  await delay(200);
  return [...MOCK_INCENTIVE_RULES];
}

export async function getIncentiveEvents(_riderId: string): Promise<IncentiveEvent[]> {
  await delay(300);
  return [...MOCK_INCENTIVE_EVENTS];
}

export async function getPenalties(_riderId: string): Promise<PenaltyEvent[]> {
  await delay(200);
  return [...MOCK_PENALTIES];
}

export async function getRatings(_riderId: string): Promise<RatingEntry[]> {
  await delay(300);
  return [...MOCK_RATINGS];
}

export async function getRiderRating(_riderId: string): Promise<RiderRating> {
  await delay(200);
  return { ...MOCK_RIDER_RATING };
}

export async function getEarnedBadges(_riderId: string): Promise<RiderBadge[]> {
  await delay(200);
  return [...MOCK_BADGES];
}

export async function getTrainingModules(): Promise<TrainingModule[]> {
  await delay(200);
  return [...MOCK_TRAINING_MODULES];
}

export async function getTrainingProgress(_riderId: string): Promise<TrainingProgress[]> {
  await delay(200);
  return [...MOCK_TRAINING_PROGRESS];
}

export async function markModuleComplete(moduleId: string): Promise<TrainingProgress> {
  await delay(600);
  return { module_id: moduleId, status: 'completed', started_at: new Date().toISOString(), completed_at: new Date().toISOString(), score: 100 };
}

export async function getDocuments(_riderId: string): Promise<RiderDocument[]> {
  await delay(300);
  return [...MOCK_DOCUMENTS];
}

export async function uploadDocument(riderId: string, type: RiderDocument['type'], fileName: string): Promise<RiderDocument> {
  await delay(800);
  return {
    id: `DOC-${Date.now()}`,
    rider_id: riderId,
    type,
    status: 'pending_verification',
    file_name: fileName,
    uploaded_at: new Date().toISOString(),
  };
}

export const CATEGORY_LABELS: Record<EarningCategory, string> = {
  delivery: 'Delivery',
  return_pickup: 'Return Pickup',
  incentive: 'Incentive',
  penalty: 'Penalty',
  bonus: 'Bonus',
  adjustment: 'Adjustment',
};

export const DOCUMENT_LABELS: Record<string, string> = {
  driving_license: 'Driving License',
  national_id: 'National ID',
  vehicle_rc: 'Vehicle RC',
  insurance: 'Insurance',
  police_clearance: 'Police Clearance',
  medical_certificate: 'Medical Certificate',
};
