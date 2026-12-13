import { useState } from 'react';
import Modal from './Modal';
import { ErrorBanner, Field, inputClass, primaryButton, secondaryButton } from './ui';
import { CATEGORIES } from '../utils/eventRules';
import { toDateTimeLocal } from '../utils/format';
import { errorMessage } from '../api/client';

const blank = { eventCode: '', name: '', venue: '', category: 'concert', dateTime: '', ticketPrice: '', seatsAvailable: '' };

/** Converts form strings into the API's types (numbers, ISO date). */
function toPayload(form) {
  return {
    eventCode: form.eventCode,
    name: form.name,
    venue: form.venue,
    category: form.category,
    dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
    ticketPrice: form.ticketPrice === '' ? undefined : Number(form.ticketPrice),
    seatsAvailable: form.seatsAvailable === '' ? undefined : Number(form.seatsAvailable),
  };
}

/** Keeps only the keys whose value differs from the original (for partial updates). */
function changedFields(payload, original) {
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => value !== original[key]));
}

/** Create / edit form for an event (admin). When `event` is given, it edits. */
export default function EventFormModal({ event, onSubmit, onClose }) {
  const editing = Boolean(event);
  const initial = editing ? { ...event, dateTime: toDateTimeLocal(event.dateTime) } : blank;
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = toPayload(form);
    const body = editing ? changedFields(payload, toPayload(initial)) : payload;
    if (editing && Object.keys(body).length === 0) {
      onClose(); // nothing changed
      return;
    }
    try {
      await onSubmit(body);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? `Edit ${event.name}` : 'New event'} onClose={onClose} wide>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Event code">
          <input required value={form.eventCode} onChange={set('eventCode')} className={`${inputClass} font-mono uppercase`} placeholder="e.g. ROCK-2027" />
        </Field>
        <Field label="Category">
          <select value={form.category} onChange={set('category')} className={`${inputClass} capitalize`}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Name">
            <input required value={form.name} onChange={set('name')} className={inputClass} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Venue">
            <input required value={form.venue} onChange={set('venue')} className={inputClass} />
          </Field>
        </div>
        <Field label="Date & time">
          <input required type="datetime-local" value={form.dateTime} onChange={set('dateTime')} className={inputClass} />
        </Field>
        <Field label="Ticket price (₹)">
          <input required type="number" min="0" step="1" value={form.ticketPrice} onChange={set('ticketPrice')} className={inputClass} />
        </Field>
        <Field label="Seats available" hint={editing ? 'Tip: use “Add seats” to top up an event.' : undefined}>
          <input required type="number" min="0" step="1" value={form.seatsAvailable} onChange={set('seatsAvailable')} className={inputClass} />
        </Field>

        <div className="sm:col-span-2">
          <ErrorBanner>{error}</ErrorBanner>
        </div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
