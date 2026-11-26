import { useState } from 'react';
import { listBookingsForExport, deleteAllBookings } from '@/lib/bookings';
import { DEFAULT_FILTERS } from '@/admin/types';

export function DeleteAllModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [step, setStep] = useState<'warn' | 'confirm-all'>('warn');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDeleteAll() {
    setBusy(true);
    setError(null);
    try {
      await deleteAllBookings();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete bookings.');
    } finally {
      setBusy(false);
    }
  }

  async function doDownloadAndDelete() {
    setBusy(true);
    setError(null);
    try {
      const rows = await listBookingsForExport(DEFAULT_FILTERS);
      if (rows.length > 0) {
        const { downloadExcel } = await import('@/lib/export');
        await downloadExcel(rows, 'zen-cabs-bookings-backup');
      }
      await deleteAllBookings();
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to back up and delete bookings.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="zc-modal-backdrop" onClick={onClose}>
      <div className="zc-modal zc-modal-wide" onClick={(e) => e.stopPropagation()}>
        {step === 'warn' ? (
          <>
            <h3>Delete all bookings?</h3>
            <p>
              This will permanently remove <b>every booking record</b> from the database. This cannot be undone.
              Choose how you want to proceed.
            </p>
            {error && <div className="zc-login-error">{error}</div>}
            <div className="zc-modal-actions zc-modal-actions--col">
              <button className="zc-btn-solid" onClick={doDownloadAndDelete} disabled={busy}>
                {busy ? 'Backing up…' : '⬇️ Download & Delete'}
              </button>
              <button className="zc-btn-danger" onClick={() => setStep('confirm-all')} disabled={busy}>
                Delete All
              </button>
              <button className="zc-btn-ghost" onClick={onClose} disabled={busy}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>Are you absolutely sure?</h3>
            <p>
              This is the last check. Clicking <b>Yes, delete everything</b> will erase all booking records with no
              backup. This cannot be undone.
            </p>
            {error && <div className="zc-login-error">{error}</div>}
            <div className="zc-modal-actions">
              <button className="zc-btn-ghost" onClick={() => setStep('warn')} disabled={busy}>
                Go back
              </button>
              <button className="zc-btn-danger" onClick={doDeleteAll} disabled={busy}>
                {busy ? 'Deleting…' : 'Yes, delete everything'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
