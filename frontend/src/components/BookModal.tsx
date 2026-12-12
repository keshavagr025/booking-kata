import { useState } from 'react';
import type { EventItem } from '../types';
import { formatMoney } from '../utils/eventStatus';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(eventSubmit: React.FormEvent) {
    eventSubmit.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onConfirm(tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 className="text-xl font-semibold">Book tickets</h2>
        <p className="mt-1 text-sm text-slate-400">{event.name}</p>
        <label className="mt-5 block text-sm font-medium text-slate-300">
          Number of tickets
          <input
            type="number"
            min={1}
            max={event.seatsAvailable}
            value={tickets}
            onChange={(change) => setTickets(Number(change.target.value))}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
          />
        </label>
        <p className="mt-3 text-sm text-slate-400">
          Total: <span className="font-semibold text-white">{formatMoney(event.ticketPrice * tickets)}</span>
        </p>
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-white/10 py-2">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-xl bg-violet-500 py-2 font-semibold hover:bg-violet-400 disabled:opacity-60"
          >
            {busy ? 'Booking…' : 'Confirm'}
          </button>
        </div>
      </form>
    </div>
  );
}
