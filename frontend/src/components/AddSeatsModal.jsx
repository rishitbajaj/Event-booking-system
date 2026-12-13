import { useState } from 'react';
import Modal from './Modal';
import { ErrorBanner, Field, inputClass, primaryButton, secondaryButton } from './ui';
import { errorMessage } from '../api/client';

/** Admin dialog to add seats to an event. */
export default function AddSeatsModal({ event, onSubmit, onClose }) {
  const [seats, setSeats] = useState(50);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = Number.isInteger(seats) && seats >= 1;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit(seats);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{event.name}</span> currently has {event.seatsAvailable} seats available.
        </p>
        <Field label="Seats to add">
          <input type="number" min="1" step="1" value={seats} onChange={(e) => setSeats(Number(e.target.value))} className={inputClass} />
        </Field>
        {valid && <p className="text-sm text-slate-500">New total: {event.seatsAvailable + seats}</p>}
        <ErrorBanner>{error}</ErrorBanner>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" disabled={!valid || saving} className={primaryButton}>
            {saving ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
