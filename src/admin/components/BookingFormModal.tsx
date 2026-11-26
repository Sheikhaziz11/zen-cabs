import { useState } from 'react';
import type { Booking, BookingInput, BookingSource, BookingStatus, PaymentMethod, PaymentStatus } from '@/admin/types';
import { CAR_TYPES } from '@/admin/types';
import { createBooking, updateBooking } from '@/lib/bookings';

const emptyForm: BookingInput = {
  customer_name: '',
  customer_phone: '',
  booking_date: new Date().toISOString().slice(0, 10),
  booking_time: '',
  pickup_location: '',
  drop_location: '',
  car_type: 'Sedan',
  vehicle_name: '',
  trip_details: '',
  price: 0,
  booking_status: 'pending',
  booking_source: 'phone',
  payment_status: 'unpaid',
  payment_method: null,
};

export function BookingFormModal({
  editing,
  onClose,
  onSaved,
}: {
  editing: Booking | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<BookingInput>(
    editing
      ? {
          customer_name: editing.customer_name,
          customer_phone: editing.customer_phone,
          booking_date: editing.booking_date,
          booking_time: editing.booking_time ?? '',
          pickup_location: editing.pickup_location,
          drop_location: editing.drop_location,
          car_type: editing.car_type,
          vehicle_name: editing.vehicle_name ?? '',
          trip_details: editing.trip_details ?? '',
          price: editing.price,
          booking_status: editing.booking_status,
          booking_source: editing.booking_source,
          payment_status: editing.payment_status,
          payment_method: editing.payment_method,
        }
      : emptyForm
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof BookingInput>(key: K, value: BookingInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customer_name.trim() || !form.customer_phone.trim() || !form.pickup_location.trim() || !form.drop_location.trim()) {
      setError('Please fill in customer name, phone, pickup and drop.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await updateBooking(editing.id, form);
      } else {
        await createBooking(form);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save booking.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="zc-modal-backdrop" onClick={onClose}>
      <div className="zc-modal zc-modal-form" onClick={(e) => e.stopPropagation()}>
        <h3>{editing ? 'Edit Booking' : 'Add Booking'}</h3>
        <form onSubmit={onSubmit} className="zc-form-grid">
          <fieldset>
            <legend>Customer</legend>
            <label>
              <span>Customer Name *</span>
              <input value={form.customer_name} onChange={(e) => set('customer_name', e.target.value)} required />
            </label>
            <label>
              <span>Phone Number *</span>
              <input value={form.customer_phone} onChange={(e) => set('customer_phone', e.target.value)} required />
            </label>
          </fieldset>

          <fieldset>
            <legend>Trip</legend>
            <div className="zc-form-row">
              <label>
                <span>Booking Date</span>
                <input type="date" value={form.booking_date} onChange={(e) => set('booking_date', e.target.value)} />
              </label>
              <label>
                <span>Booking Time</span>
                <input type="time" value={form.booking_time ?? ''} onChange={(e) => set('booking_time', e.target.value)} />
              </label>
            </div>
            <label>
              <span>Pickup Location *</span>
              <input value={form.pickup_location} onChange={(e) => set('pickup_location', e.target.value)} required />
            </label>
            <label>
              <span>Drop Location *</span>
              <input value={form.drop_location} onChange={(e) => set('drop_location', e.target.value)} required />
            </label>
            <label>
              <span>Trip Details / Notes</span>
              <textarea rows={2} value={form.trip_details ?? ''} onChange={(e) => set('trip_details', e.target.value)} />
            </label>
          </fieldset>

          <fieldset>
            <legend>Vehicle</legend>
            <div className="zc-form-row">
              <label>
                <span>Car Type</span>
                <select value={form.car_type} onChange={(e) => set('car_type', e.target.value)}>
                  {CAR_TYPES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Vehicle Name</span>
                <input value={form.vehicle_name ?? ''} onChange={(e) => set('vehicle_name', e.target.value)} placeholder="e.g. Dzire" />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Financial</legend>
            <div className="zc-form-row">
              <label>
                <span>Price / Fare (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => set('price', Number(e.target.value))}
                />
              </label>
              <label>
                <span>Payment Status</span>
                <select value={form.payment_status} onChange={(e) => set('payment_status', e.target.value as PaymentStatus)}>
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partially Paid</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
            </div>
            <label>
              <span>Payment Method</span>
              <select
                value={form.payment_method ?? ''}
                onChange={(e) => set('payment_method', (e.target.value || null) as PaymentMethod | null)}
              >
                <option value="">—</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </label>
          </fieldset>

          <fieldset>
            <legend>Booking</legend>
            <div className="zc-form-row">
              <label>
                <span>Status</span>
                <select value={form.booking_status} onChange={(e) => set('booking_status', e.target.value as BookingStatus)}>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
              <label>
                <span>Source</span>
                <select value={form.booking_source} onChange={(e) => set('booking_source', e.target.value as BookingSource)}>
                  <option value="phone">Phone Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="website">Website</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>
          </fieldset>

          {error && <div className="zc-login-error">{error}</div>}

          <div className="zc-modal-actions">
            <button type="button" className="zc-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="zc-btn-solid" disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save Changes' : 'Add Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
