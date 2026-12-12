import { useState } from 'react';
import { Calendar, MapPin, Minus, Plus, Radio, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatDateTime, formatMoney, getCategoryCover, hasStarted } from '../utils/eventStatus';
import { SeatMap3D } from './SeatMap3D';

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
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className={`bg-gradient-to-r ${getCategoryCover(event.category)} px-6 py-4 text-white`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-white/20 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider">
                  {event.eventCode}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold">
                  <Radio size={10} /> Live seats
                </span>
              </div>
              <h2 id="book-modal-title" className="font-display mt-1.5 text-xl font-extrabold">
                Book tickets
              </h2>
              <p className="text-sm text-white/90">{event.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking dialog"
              className="rounded-xl bg-white/15 p-1.5 text-white transition hover:bg-white/25"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-semibold text-slate-900">
              <MapPin size={13} className="text-rose-500" /> {event.venue}
            </p>
            <p className="mt-1 flex items-center gap-1.5">
              <Calendar size={13} className="text-indigo-500" /> {formatDateTime(event.startsAt)}
            </p>
            <p className={`mt-1.5 font-semibold ${soldOut ? 'text-rose-600' : 'text-emerald-700'}`}>
              {soldOut ? 'Sold out' : `${event.seatsAvailable} seats available`} · {formatMoney(event.ticketPrice)} each
            </p>
          </div>

          <SeatMap3D
            seatsAvailable={event.seatsAvailable}
            selectedTickets={isValidTickets ? parsedTickets : 0}
            onSelectCount={(count) => {
              setTicketInput(String(count));
              setError('');
            }}
          />

          <div>
            <label htmlFor="ticket-count-input" className="block text-sm font-semibold text-slate-800">
              Number of tickets
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={soldOut || started || !Number.isInteger(parsedTickets) || parsedTickets <= 1}
                onClick={() => stepTickets(-1)}
                className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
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
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-center text-lg font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={soldOut || started || (Number.isInteger(parsedTickets) && parsedTickets >= event.seatsAvailable)}
                onClick={() => stepTickets(1)}
                className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm">
            <span className="font-medium text-slate-700">Total amount</span>
            <span className="font-display text-xl font-extrabold text-indigo-700" data-testid="booking-total">
              {isValidTickets ? formatMoney(totalAmount) : '—'}
            </span>
          </div>

          {soldOut ? (
            <p className="text-sm font-medium text-rose-600">This event just sold out.</p>
          ) : started ? (
            <p className="text-sm font-medium text-rose-600">This event has already started.</p>
          ) : (
            !isValidTickets && (
              <p className="text-sm font-medium text-amber-700">
                Please enter a whole number from 1 to {event.seatsAvailable}.
              </p>
            )
          )}
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !isValidTickets}
              className="btn-3d flex-1 rounded-2xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {busy ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
