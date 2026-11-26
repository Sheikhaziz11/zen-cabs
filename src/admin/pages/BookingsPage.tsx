import { useCallback, useEffect, useState } from 'react';
import type { Booking, BookingFilters, DateRangePreset } from '@/admin/types';
import { DEFAULT_FILTERS, CAR_TYPES, STATUS_LABELS, SOURCE_LABELS, PAYMENT_STATUS_LABELS } from '@/admin/types';
import { listBookings, deleteBooking, listBookingsForExport } from '@/lib/bookings';
import { BookingFormModal } from '@/admin/components/BookingFormModal';
import { ConfirmModal } from '@/admin/components/ConfirmModal';
import { DeleteAllModal } from '@/admin/components/DeleteAllModal';

const DATE_PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'this_week', label: 'This Week' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'custom', label: 'Custom Range' },
];

const PAGE_SIZE = 20;

export function BookingsPage() {
  const [filters, setFilters] = useState<BookingFilters>(DEFAULT_FILTERS);
  const [rows, setRows] = useState<Booking[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listBookings(filters, page, PAGE_SIZE)
      .then(({ rows, count }) => {
        setRows(rows);
        setCount(count);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load bookings.'))
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => setPage(1), [filters]);

  function set<K extends keyof BookingFilters>(key: K, value: BookingFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  async function onExport(kind: 'csv' | 'xlsx') {
    const all = await listBookingsForExport(filters);
    if (all.length === 0) return;
    const { downloadCSV, downloadExcel } = await import('@/lib/export');
    if (kind === 'csv') downloadCSV(all, 'zen-cabs-bookings');
    else await downloadExcel(all, 'zen-cabs-bookings');
  }

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  return (
    <div className="zc-bookings">
      <div className="zc-bookings-head">
        <div className="zc-search">
          <input
            placeholder="Search name, phone, booking ID, pickup, drop…"
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
          />
        </div>
        <div className="zc-bookings-actions">
          <button className="zc-btn-ghost" onClick={() => onExport('csv')}>
            ⬇ CSV
          </button>
          <button className="zc-btn-ghost" onClick={() => onExport('xlsx')}>
            ⬇ Excel
          </button>
          <button className="zc-btn-solid" onClick={() => { setEditing(null); setFormOpen(true); }}>
            + Add Booking
          </button>
        </div>
      </div>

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
        <select value={filters.status} onChange={(e) => set('status', e.target.value as BookingFilters['status'])}>
          <option value="all">All Status</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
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
          {Object.entries(SOURCE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={filters.payment} onChange={(e) => set('payment', e.target.value as BookingFilters['payment'])}>
          <option value="all">All Payment</option>
          {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="zc-btn-ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
          Reset
        </button>
      </div>

      {error && <div className="zc-admin-error">{error}</div>}
      {loading ? (
        <div className="zc-admin-loading">Loading bookings…</div>
      ) : rows.length === 0 ? (
        <div className="zc-empty">No bookings match these filters.</div>
      ) : (
        <>
          <div className="zc-booking-cards">
            {rows.map((b) => (
              <div className="zc-booking-card" key={b.id}>
                <div className="zc-booking-card-top">
                  <b>{b.booking_id}</b>
                  <span className={`zc-pill zc-pill-${b.booking_status}`}>{STATUS_LABELS[b.booking_status]}</span>
                </div>
                <div className="zc-booking-card-row">
                  <span>{b.customer_name}</span>
                  <span>{b.customer_phone}</span>
                </div>
                <div className="zc-booking-card-route">
                  {b.pickup_location} → {b.drop_location}
                </div>
                <div className="zc-booking-card-row">
                  <span>{b.booking_date}{b.booking_time ? ` · ${b.booking_time}` : ''}</span>
                  <span>{b.car_type}</span>
                </div>
                <div className="zc-booking-card-row">
                  <b>₹{Number(b.price).toLocaleString('en-IN')}</b>
                  <span>{PAYMENT_STATUS_LABELS[b.payment_status]} · {SOURCE_LABELS[b.booking_source]}</span>
                </div>
                <div className="zc-booking-card-actions">
                  <button onClick={() => { setEditing(b); setFormOpen(true); }}>Edit</button>
                  <button className="danger" onClick={() => setDeleteTarget(b)}>Delete</button>
                </div>
              </div>
            ))}
          </div>

          <div className="zc-pagination">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← Prev
            </button>
            <span>
              Page {page} of {totalPages} · {count} bookings
            </span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </button>
          </div>
        </>
      )}

      <div className="zc-danger-zone">
        <button className="zc-btn-danger-outline" onClick={() => setDeleteAllOpen(true)}>
          Delete All Bookings
        </button>
      </div>

      {formOpen && (
        <BookingFormModal
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            load();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete this booking?"
          body={`Booking ${deleteTarget.booking_id} for ${deleteTarget.customer_name} will be permanently removed.`}
          confirmLabel="Delete Booking"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await deleteBooking(deleteTarget.id);
            setDeleteTarget(null);
            load();
          }}
        />
      )}

      {deleteAllOpen && (
        <DeleteAllModal
          onClose={() => setDeleteAllOpen(false)}
          onDone={() => {
            setDeleteAllOpen(false);
            load();
          }}
        />
      )}
    </div>
  );
}
