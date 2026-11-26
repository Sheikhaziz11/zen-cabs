import type { DateRangePreset } from '@/admin/types';

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = x.getDay(); // 0 = Sunday
  const diff = (day + 6) % 7; // Monday as start of week
  x.setDate(x.getDate() - diff);
  return x;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

/** Returns an inclusive [from, to] ISO date pair (YYYY-MM-DD) for a preset, or null for 'all'/'custom'. */
export function resolveDateRange(
  preset: DateRangePreset,
  custom?: { from?: string; to?: string }
): { from: string; to: string } | null {
  const now = new Date();
  switch (preset) {
    case 'today': {
      const t = toISODate(now);
      return { from: t, to: t };
    }
    case 'yesterday': {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const t = toISODate(y);
      return { from: t, to: t };
    }
    case 'this_week':
      return { from: toISODate(startOfWeek(now)), to: toISODate(now) };
    case 'last_7_days': {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      return { from: toISODate(d), to: toISODate(now) };
    }
    case 'this_month':
      return { from: toISODate(startOfMonth(now)), to: toISODate(now) };
    case 'last_month': {
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { from: toISODate(startOfMonth(lastMonthDate)), to: toISODate(endOfMonth(lastMonthDate)) };
    }
    case 'custom':
      if (custom?.from && custom?.to) return { from: custom.from, to: custom.to };
      return null;
    case 'all':
    default:
      return null;
  }
}

export function last30DaysRange(): { from: string; to: string } {
  const now = new Date();
  const d = new Date(now);
  d.setDate(d.getDate() - 29);
  return { from: toISODate(d), to: toISODate(now) };
}
