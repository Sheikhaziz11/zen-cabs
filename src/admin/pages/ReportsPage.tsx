import { useEffect, useState } from 'react';
import type { BookingFilters, DateRangePreset } from '@/admin/types';
import { DEFAULT_FILTERS, CAR_TYPES } from '@/admin/types';
import { listBookingsForExport } from '@/lib/bookings';
import { resolveDateRange } from '@/lib/dateRanges';
import type { Booking } from '@/admin/types';

const DATE_PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'this_week', label: 'This Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'custom', label: 'Custom Range' },
  { id: 'all', label: 'All Time' },
];

function money(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function ReportsPage() {
  const [filters, setFilters] = useState<BookingFilters>({ ...DEFAULT_FILTERS, datePreset: 'this_month' });
  const [rows, setRows] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listBookingsForExport(filters)
      .then(setRows)
      .finally(() => setLoading(false));
  }, [filters]);

  function set<K extends keyof BookingFilters>(key: K, value: BookingFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  const totalRevenue = rows.reduce((s, r) => s + Number(r.price || 0), 0);
  const completed = rows.filter((r) => r.booking_status === 'completed').length;
  const cancelled = rows.filter((r) => r.booking_status === 'cancelled').length;
  const pending = rows.filter((r) => r.booking_status === 'pending').length;
  const paid = rows.reduce((s, r) => (r.payment_status === 'paid' ? s + Number(r.price || 0) : s), 0);
  const unpaid = rows.reduce((s, r) => (r.payment_status === 'unpaid' ? s + Number(r.price || 0) : s), 0);
  const avgValue = rows.length ? totalRevenue / rows.length : 0;

  const byCarType = new Map<string, { count: number; revenue: number }>();
  const bySource = new Map<string, { count: number; revenue: number }>();
  for (const r of rows) {
    const c = byCarType.get(r.car_type) ?? { count: 0, revenue: 0 };
    c.count += 1;
    c.revenue += Number(r.price || 0);
    byCarType.set(r.car_type, c);

    const s = bySource.get(r.booking_source) ?? { count: 0, revenue: 0 };
    s.count += 1;
    s.revenue += Number(r.price || 0);
    bySource.set(r.booking_source, s);
  }

  const range = resolveDateRange(filters.datePreset, { from: filters.dateFrom, to: filters.dateTo }) ?? {
    from: 'inception',
    to: new Date().toISOString().slice(0, 10),
  };

  return (
    <div className="zc-reports">
      <div className="zc-filters">
        <select value={filters.datePreset} onChange={(e) => set('datePreset', e.target.value as DateRangePreset)}>
          {DATE_PRESETS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        {filters.datePreset === 'custom' && (
          <>
            <input type="date" value={filters.dateFrom ?? ''} onChange={(e) => set('dateFrom', e.target.value)} />
            <input type="date" value={filters.dateTo ?? ''} onChange={(e) => set('dateTo', e.target.value)} />
          </>
        )}
        <select value={filters.carType} onChange={(e) => set('carType', e.target.value)}>
          <option value="all">All Vehicles</option>
          {CAR_TYPES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={filters.source} onChange={(e) => set('source', e.target.value as BookingFilters['source'])}>
          <option value="all">All Sources</option>
          <option value="phone">Phone Call</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="website">Website</option>
          <option value="other">Other</option>
        </select>
      </div>

      {loading ? (
        <div className="zc-admin-loading">Loading report…</div>
      ) : (
        <>
          <div className="zc-stat-grid zc-stat-grid--reports">
            <div className="zc-stat-card"><div className="zc-stat-label">Total Bookings</div><div className="zc-stat-value">{rows.length}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Total Revenue</div><div className="zc-stat-value">{money(totalRevenue)}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Avg. Booking Value</div><div className="zc-stat-value">{money(Math.round(avgValue))}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Completed</div><div className="zc-stat-value">{completed}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Cancelled</div><div className="zc-stat-value">{cancelled}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Pending</div><div className="zc-stat-value">{pending}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Paid Amount</div><div className="zc-stat-value">{money(paid)}</div></div>
            <div className="zc-stat-card"><div className="zc-stat-label">Unpaid Amount</div><div className="zc-stat-value">{money(unpaid)}</div></div>
          </div>

          <div className="zc-dash-split">
            <div className="zc-panel">
              <h3>By Car Type</h3>
              <table className="zc-mini-table">
                <thead><tr><th>Car Type</th><th>Bookings</th><th>Revenue</th></tr></thead>
                <tbody>
                  {Array.from(byCarType.entries()).map(([k, v]) => (
                    <tr key={k}><td>{k}</td><td>{v.count}</td><td>{money(v.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="zc-panel">
              <h3>By Source</h3>
              <table className="zc-mini-table">
                <thead><tr><th>Source</th><th>Bookings</th><th>Revenue</th></tr></thead>
                <tbody>
                  {Array.from(bySource.entries()).map(([k, v]) => (
                    <tr key={k}><td>{k}</td><td>{v.count}</td><td>{money(v.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="zc-export-row">
            <button className="zc-btn-ghost" onClick={async () => { const { downloadCSV } = await import('@/lib/export'); downloadCSV(rows, 'zen-cabs-report'); }} disabled={!rows.length}>
              ⬇ Download CSV
            </button>
            <button className="zc-btn-ghost" onClick={async () => { const { downloadExcel } = await import('@/lib/export'); await downloadExcel(rows, 'zen-cabs-report'); }} disabled={!rows.length}>
              ⬇ Download Excel
            </button>
            <button
              className="zc-btn-solid"
              disabled={!rows.length}
              onClick={async () => {
                const { downloadPDF } = await import('@/lib/export');
                await downloadPDF(rows, { from: range.from, to: range.to, totals: { count: rows.length, revenue: totalRevenue, completed, cancelled, pending } });
              }}
            >
              ⬇ Download PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}
