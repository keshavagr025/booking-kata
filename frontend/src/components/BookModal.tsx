import { useState } from 'react';
import { Minus, Plus, Radio, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatDateTime, formatMoney, hasStarted } from '../utils/eventStatus';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [ticketInput, setTicketInput] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable <= 0;
  const parsedTickets = /^\d+$/.test(ticketInput.trim()) ? Number(ticketInput.trim()) : NaN;
  const isValidTickets =
    !started &&
    !soldOut &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;
  const totalAmount = isValidTickets ? event.ticketPrice * parsedTickets : 0;

  function stepTickets(delta: number) {
    const base = Number.isInteger(parsedTickets) ? parsedTickets : 1;
    const next = Math.max(1, Math.min(Math.max(1, event.seatsAvailable), base + delta));
    setTicketInput(String(next));
    setError('');
  }

  async function handleSubmit(eventSubmit: React.FormEvent) {
    eventSubmit.preventDefault();
    if (!isValidTickets) {
      setError(
        soldOut
          ? 'This event just sold out.'
          : started
            ? 'This event has already started.'
            : `Enter a whole number between 1 and ${event.seatsAvailable}.`
      );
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
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="font-mono text-xs uppercase tracking-widest text-amber-300">{event.eventCode}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <Radio size={10} /> Live seats
              </span>
            </div>
            <h2 id="book-modal-title" className="mt-1 text-xl font-bold text-white">
              Book tickets
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/80 p-3.5 text-xs text-slate-300">
          <p className="font-medium text-white">{event.venue}</p>
          <p className="mt-1 text-slate-400">{formatDateTime(event.startsAt)}</p>
          <p className={`mt-1.5 font-medium ${soldOut ? 'text-rose-300' : 'text-emerald-300'}`}>
            {soldOut ? 'Sold out' : `${event.seatsAvailable} seats available`} · {formatMoney(event.ticketPrice)} each
          </p>
        </div>

        <div className="mt-5">
          <label htmlFor="ticket-count-input" className="block text-sm font-medium text-slate-300">
            Number of tickets
          </label>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease tickets"
              disabled={soldOut || started || !Number.isInteger(parsedTickets) || parsedTickets <= 1}
              onClick={() => stepTickets(-1)}
              className="rounded-xl border border-white/10 bg-slate-950 p-2.5 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <Minus size={16} />
            </button>
            <input
              id="ticket-count-input"
              type="number"
              min={1}
              max={Math.max(1, event.seatsAvailable)}
              step={1}
              value={ticketInput}
              onChange={(change) => {
                setTicketInput(change.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-center text-base font-bold text-white"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              disabled={soldOut || started || (Number.isInteger(parsedTickets) && parsedTickets >= event.seatsAvailable)}
              onClick={() => stepTickets(1)}
              className="rounded-xl border border-white/10 bg-slate-950 p-2.5 text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
          <span className="text-slate-300">Total amount</span>
          <span className="text-xl font-extrabold text-white" data-testid="booking-total">
            {isValidTickets ? formatMoney(totalAmount) : '—'}
          </span>
        </div>

        {soldOut ? (
          <p className="mt-3 text-sm text-rose-300">This event just sold out.</p>
        ) : started ? (
          <p className="mt-3 text-sm text-rose-300">This event has already started.</p>
        ) : (
          !isValidTickets && (
            <p className="mt-3 text-sm text-amber-300">
              Please enter a whole number from 1 to {event.seatsAvailable}.
            </p>
          )
        )}
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !isValidTickets}
            className="flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:from-violet-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </div>
  );
}
