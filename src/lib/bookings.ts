import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { resolveDateRange, last30DaysRange } from '@/lib/dateRanges';
import type { Booking, BookingFilters, BookingInput } from '@/admin/types';

const TABLE = 'bookings';
const LOCAL_KEY = 'zen-cabs-local-bookings';

function readLocal(): Booking[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as Booking[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(rows: Booking[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
}

function applyLocalFilters(rows: Booking[], filters: BookingFilters): Booking[] {
  let out = [...rows];
  const range = resolveDateRange(filters.datePreset, { from: filters.dateFrom, to: filters.dateTo });
  if (range) out = out.filter((r) => r.booking_date >= range.from && r.booking_date <= range.to);
  if (filters.status !== 'all') out = out.filter((r) => r.booking_status === filters.status);
  if (filters.carType !== 'all') out = out.filter((r) => r.car_type === filters.carType);
  if (filters.source !== 'all') out = out.filter((r) => r.booking_source === filters.source);
  if (filters.payment !== 'all') out = out.filter((r) => r.payment_status === filters.payment);
  const s = filters.search.trim().toLowerCase();
  if (s) {
    out = out.filter((r) =>
      [r.customer_name, r.customer_phone, r.booking_id, r.pickup_location, r.drop_location]
        .some((v) => String(v ?? '').toLowerCase().includes(s))
    );
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function nextBookingId(rows: Booking[]) {
  const max = rows.reduce((m, r) => {
    const n = Number(String(r.booking_id || '').replace(/\D/g, ''));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `ZC-${String(max + 1).padStart(5, '0')}`;
}

function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function listBookings(
  filters: BookingFilters,
  page = 1,
  pageSize = 25
): Promise<{ rows: Booking[]; count: number }> {
  if (!isSupabaseConfigured) {
    const filtered = applyLocalFilters(readLocal(), filters);
    const from = (page - 1) * pageSize;
    return { rows: filtered.slice(from, from + pageSize), count: filtered.length };
  }

  let q = supabase.from(TABLE).select('*', { count: 'exact' });
  const range = resolveDateRange(filters.datePreset, { from: filters.dateFrom, to: filters.dateTo });
  if (range) q = q.gte('booking_date', range.from).lte('booking_date', range.to);
  if (filters.status !== 'all') q = q.eq('booking_status', filters.status);
  if (filters.carType !== 'all') q = q.eq('car_type', filters.carType);
  if (filters.source !== 'all') q = q.eq('booking_source', filters.source);
  if (filters.payment !== 'all') q = q.eq('payment_status', filters.payment);
  if (filters.search.trim()) {
    const s = filters.search.trim();
    q = q.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%,booking_id.ilike.%${s}%,pickup_location.ilike.%${s}%,drop_location.ilike.%${s}%`);
  }
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  q = q.order('created_at', { ascending: false }).range(from, to);
  const { data, error, count } = await q;
  if (error) throw error;
  return { rows: (data ?? []) as Booking[], count: count ?? 0 };
}

export async function listBookingsForExport(filters: BookingFilters): Promise<Booking[]> {
  if (!isSupabaseConfigured) return applyLocalFilters(readLocal(), filters).slice(0, 5000);

  let q = supabase.from(TABLE).select('*');
  const range = resolveDateRange(filters.datePreset, { from: filters.dateFrom, to: filters.dateTo });
  if (range) q = q.gte('booking_date', range.from).lte('booking_date', range.to);
  if (filters.status !== 'all') q = q.eq('booking_status', filters.status);
  if (filters.carType !== 'all') q = q.eq('car_type', filters.carType);
  if (filters.source !== 'all') q = q.eq('booking_source', filters.source);
  if (filters.payment !== 'all') q = q.eq('payment_status', filters.payment);
  if (filters.search.trim()) {
    const s = filters.search.trim();
    q = q.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%,booking_id.ilike.%${s}%,pickup_location.ilike.%${s}%,drop_location.ilike.%${s}%`);
  }
  q = q.order('booking_date', { ascending: false }).limit(5000);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Booking[];
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  if (!isSupabaseConfigured) {
    const rows = readLocal();
    const now = new Date().toISOString();
    const row: Booking = { ...input, id: makeId(), booking_id: nextBookingId(rows), created_at: now, updated_at: now };
    writeLocal([row, ...rows]);
    return row;
  }
  const { data, error } = await supabase.from(TABLE).insert([{ ...input, booking_id: '' }]).select().single();
  if (error) throw error;
  return data as Booking;
}

export async function updateBooking(id: string, input: Partial<BookingInput>): Promise<Booking> {
  if (!isSupabaseConfigured) {
    const rows = readLocal();
    let updated: Booking | null = null;
    const next = rows.map((r) => {
      if (r.id !== id) return r;
      updated = { ...r, ...input, updated_at: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new Error('Booking not found.');
    writeLocal(next);
    return updated;
  }
  const { data, error } = await supabase.from(TABLE).update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Booking;
}

export async function deleteBooking(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocal(readLocal().filter((r) => r.id !== id));
    return;
  }
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw error;
}

export async function deleteAllBookings(): Promise<void> {
  if (!isSupabaseConfigured) {
    writeLocal([]);
    return;
  }
  const { error } = await supabase.from(TABLE).delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) throw error;
}

export type PeriodStat = { count: number; revenue: number };

async function periodStat(from: string, to: string): Promise<PeriodStat> {
  if (!isSupabaseConfigured) {
    const rows = readLocal().filter((r) => r.booking_date >= from && r.booking_date <= to);
    return { count: rows.length, revenue: rows.reduce((sum, r) => sum + Number(r.price || 0), 0) };
  }
  const { data, error, count } = await supabase.from(TABLE).select('price', { count: 'exact' }).gte('booking_date', from).lte('booking_date', to);
  if (error) throw error;
  const revenue = (data ?? []).reduce((sum, r: { price: number }) => sum + Number(r.price || 0), 0);
  return { count: count ?? 0, revenue };
}

export async function getDashboardStats() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const startOfWeekDate = new Date(now);
  const day = startOfWeekDate.getDay();
  startOfWeekDate.setDate(startOfWeekDate.getDate() - ((day + 6) % 7));
  const weekFrom = startOfWeekDate.toISOString().slice(0, 10);
  const monthFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const [todayStat, weekStat, monthStat, totalStat] = await Promise.all([
    periodStat(today, today),
    periodStat(weekFrom, today),
    periodStat(monthFrom, today),
    periodStat('1970-01-01', today),
  ]);
  return { today: todayStat, week: weekStat, month: monthStat, total: totalStat };
}

export type DailyPoint = { date: string; bookings: number; revenue: number };

export async function getBookingTrend(days: 7 | 30 = 30): Promise<DailyPoint[]> {
  const { from, to } = days === 7
    ? (() => {
        const d = new Date();
        const start = new Date(d);
        start.setDate(start.getDate() - 6);
        return { from: start.toISOString().slice(0, 10), to: d.toISOString().slice(0, 10) };
      })()
    : last30DaysRange();

  const data = !isSupabaseConfigured
    ? readLocal().filter((r) => r.booking_date >= from && r.booking_date <= to).map((r) => ({ booking_date: r.booking_date, price: r.price }))
    : await (async () => {
        const { data, error } = await supabase.from(TABLE).select('booking_date, price').gte('booking_date', from).lte('booking_date', to);
        if (error) throw error;
        return (data ?? []) as { booking_date: string; price: number }[];
      })();

  const map = new Map<string, DailyPoint>();
  const cursor = new Date(from);
  const end = new Date(to);
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    map.set(key, { date: key, bookings: 0, revenue: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const row of data) {
    const pt = map.get(row.booking_date);
    if (pt) {
      pt.bookings += 1;
      pt.revenue += Number(row.price || 0);
    }
  }
  return Array.from(map.values());
}

export type BreakdownPoint = { label: string; count: number; revenue: number };

async function breakdownBy(column: 'car_type' | 'booking_source' | 'booking_status'): Promise<BreakdownPoint[]> {
  const data = !isSupabaseConfigured
    ? readLocal().map((r) => ({ [column]: r[column], price: r.price }))
    : await (async () => {
        const { data, error } = await supabase.from(TABLE).select(`${column}, price`);
        if (error) throw error;
        return (data ?? []) as Record<string, unknown>[];
      })();

  const map = new Map<string, BreakdownPoint>();
  for (const row of data as Record<string, unknown>[]) {
    const label = String(row[column] ?? 'Other');
    const existing = map.get(label) ?? { label, count: 0, revenue: 0 };
    existing.count += 1;
    existing.revenue += Number((row.price as number) || 0);
    map.set(label, existing);
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export const getCarTypeBreakdown = () => breakdownBy('car_type');
export const getSourceBreakdown = () => breakdownBy('booking_source');
export const getStatusBreakdown = () => breakdownBy('booking_status');
