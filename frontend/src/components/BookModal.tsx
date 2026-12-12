import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatDateTime, formatMoney } from '../utils/eventStatus';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [ticketInput, setTicketInput] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const parsedTickets = /^\d+$/.test(ticketInput.trim()) ? Number(ticketInput.trim()) : NaN;
  const isValidTickets =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= event.seatsAvailable;
  const totalAmount = isValidTickets ? event.ticketPrice * parsedTickets : 0;

  function stepTickets(delta: number) {
    const base = Number.isInteger(parsedTickets) ? parsedTickets : 1;
    const next = Math.max(1, Math.min(event.seatsAvailable, base + delta));
    setTicketInput(String(next));
    setError('');
  }

  async function handleSubmit(eventSubmit: React.FormEvent) {
    eventSubmit.preventDefault();
    if (!isValidTickets) {
      setError(`Enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setError('');
    setBusy(true);
    try {
      await onConfirm(parsedTickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-amber-300">{event.eventCode}</p>
            <h2 id="book-modal-title" className="mt-1 text-xl font-semibold text-white">
              Book tickets
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/70 p-3 text-xs text-slate-300">
          <p>{event.venue}</p>
          <p className="mt-1 text-slate-400">{formatDateTime(event.startsAt)}</p>
          <p className="mt-1 text-emerald-300">{event.seatsAvailable} seats available · {formatMoney(event.ticketPrice)} each</p>
        </div>

        <div className="mt-5">
          <label htmlFor="ticket-count-input" className="block text-sm font-medium text-slate-300">
            Number of tickets
          </label>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease tickets"
              disabled={!Number.isInteger(parsedTickets) || parsedTickets <= 1}
              onClick={() => stepTickets(-1)}
              className="rounded-xl border border-white/10 bg-slate-950 p-2.5 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <Minus size={16} />
            </button>
            <input
              id="ticket-count-input"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={ticketInput}
              onChange={(change) => {
                setTicketInput(change.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-center text-base font-semibold text-white"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              disabled={Number.isInteger(parsedTickets) && parsedTickets >= event.seatsAvailable}
              onClick={() => stepTickets(1)}
              className="rounded-xl border border-white/10 bg-slate-950 p-2.5 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm">
          <span className="text-slate-300">Total amount</span>
          <span className="text-lg font-bold text-white" data-testid="booking-total">
            {isValidTickets ? formatMoney(totalAmount) : '—'}
          </span>
        </div>

        {!isValidTickets && (
          <p className="mt-3 text-sm text-amber-300">
            Please enter a whole number from 1 to {event.seatsAvailable}.
          </p>
        )}
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm font-medium hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !isValidTickets}
            className="flex-1 rounded-xl bg-violet-500 py-2.5 text-sm font-semibold text-white hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </div>
  );
}
