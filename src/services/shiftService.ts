import type { ShiftRecord, AttendanceRecord, WorkingHoursSummary, BreakType } from '../types';

// ─── Helpers ──────────────────────────────────────────────────

function minutesBetween(a: string, b: string): number {
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function calcLiveWorking(shift: ShiftRecord): {
  working_minutes: number;
  break_minutes: number;
  overtime_minutes: number;
  elapsed_minutes: number;
} {
  if (!shift.actual_start) return { working_minutes: 0, break_minutes: 0, overtime_minutes: 0, elapsed_minutes: 0 };
  const now = new Date().toISOString();
  const breakMins = shift.breaks.reduce((sum, b) => {
    if (b.duration_minutes) return sum + b.duration_minutes;
    if (!b.ended_at) return sum + minutesBetween(b.started_at, now);
    return sum;
  }, 0);
  const elapsed = minutesBetween(shift.actual_start, now);
  const working = Math.max(0, elapsed - breakMins);
  const overtime = Math.max(0, working - 480);
  return { working_minutes: working, break_minutes: breakMins, overtime_minutes: overtime, elapsed_minutes: elapsed };
}

// ─── Mock shift state ─────────────────────────────────────────

let _shift: ShiftRecord | null = null;

export async function startShift(driverId: string, tripId?: string): Promise<ShiftRecord> {
  await new Promise(r => setTimeout(r, 400));
  const now = new Date();
  const sched = new Date(now); sched.setHours(9, 0, 0, 0);
  const lateBy = Math.max(0, Math.round((now.getTime() - sched.getTime()) / 60000) - 15);

  _shift = {
    id: `SHIFT-${Date.now()}`,
    driver_id: driverId,
    shift_date: now.toISOString().split('T')[0],
    scheduled_start: sched.toISOString(),
    scheduled_end: new Date(sched.getTime() + 9 * 3600000).toISOString(),
    actual_start: now.toISOString(),
    status: 'active',
    breaks: [],
    working_minutes: 0,
    break_minutes: 0,
    overtime_minutes: 0,
    idle_minutes: 0,
    attendance_status: lateBy > 0 ? 'late' : 'present',
    late_by_minutes: lateBy,
    trip_id: tripId,
  };
  return { ..._shift };
}

export async function endShift(shift: ShiftRecord): Promise<ShiftRecord> {
  await new Promise(r => setTimeout(r, 400));
  const now = new Date().toISOString();
  const breakMins = shift.breaks.reduce((s, b) => s + (b.duration_minutes ?? 0), 0);
  const total = minutesBetween(shift.actual_start!, now);
  const working = Math.max(0, total - breakMins);
  _shift = { ...shift, actual_end: now, status: 'ended', working_minutes: working, break_minutes: breakMins, overtime_minutes: Math.max(0, working - 480) };
  return { ..._shift };
}

export async function startBreak(shift: ShiftRecord, breakType: BreakType): Promise<ShiftRecord> {
  await new Promise(r => setTimeout(r, 200));
  const b = { id: `BRK-${Date.now()}`, shift_id: shift.id, break_type: breakType, started_at: new Date().toISOString() };
  _shift = { ...shift, breaks: [...shift.breaks, b], status: breakType === 'lunch' ? 'on_lunch' : 'on_break' };
  return { ..._shift };
}

export async function endBreak(shift: ShiftRecord): Promise<ShiftRecord> {
  await new Promise(r => setTimeout(r, 200));
  const now = new Date().toISOString();
  const breaks = shift.breaks.map(b => b.ended_at ? b : { ...b, ended_at: now, duration_minutes: minutesBetween(b.started_at, now) });
  _shift = { ...shift, breaks, status: 'active' };
  return { ..._shift };
}

// ─── Mock attendance history ──────────────────────────────────

function pastDate(daysAgo: number): string {
  const d = new Date(); d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

function clockAt(h: number, m = 0): string {
  const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString();
}

const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { id: 'ATT-001', driver_id: 'DRV-001', date: pastDate(0), status: 'present', clock_in: clockAt(9, 2),  clock_out: clockAt(18, 10), working_hours: 8.8, overtime_hours: 0.8 },
  { id: 'ATT-002', driver_id: 'DRV-001', date: pastDate(1), status: 'present', clock_in: clockAt(9, 0),  clock_out: clockAt(18, 0),  working_hours: 8.0, overtime_hours: 0 },
  { id: 'ATT-003', driver_id: 'DRV-001', date: pastDate(2), status: 'late',    clock_in: clockAt(9, 42), clock_out: clockAt(18, 30), working_hours: 7.5, overtime_hours: 0 },
  { id: 'ATT-004', driver_id: 'DRV-001', date: pastDate(3), status: 'present', clock_in: clockAt(8, 55), clock_out: clockAt(17, 58), working_hours: 8.0, overtime_hours: 0 },
  { id: 'ATT-005', driver_id: 'DRV-001', date: pastDate(4), status: 'absent',  working_hours: 0, overtime_hours: 0 },
  { id: 'ATT-006', driver_id: 'DRV-001', date: pastDate(5), status: 'present', clock_in: clockAt(9, 5),  clock_out: clockAt(19, 15), working_hours: 9.5, overtime_hours: 1.5 },
  { id: 'ATT-007', driver_id: 'DRV-001', date: pastDate(6), status: 'half_day',clock_in: clockAt(9, 0),  clock_out: clockAt(13, 0),  working_hours: 4.0, overtime_hours: 0 },
];

export async function getAttendanceHistory(_driverId: string): Promise<AttendanceRecord[]> {
  await new Promise(r => setTimeout(r, 500));
  return MOCK_ATTENDANCE;
}

export async function getWeeklySummary(_driverId: string): Promise<WorkingHoursSummary> {
  await new Promise(r => setTimeout(r, 300));
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 6);
  return {
    week_start: weekStart.toISOString().split('T')[0],
    week_end:   new Date().toISOString().split('T')[0],
    total_working_hours: 45.8,
    total_overtime_hours: 2.3,
    total_break_minutes: 385,
    days_present: 5,
    days_absent: 1,
    days_late: 1,
    daily: MOCK_ATTENDANCE,
  };
}
