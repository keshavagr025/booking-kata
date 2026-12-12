import { useState } from 'react';
import { Clock, MapPin, QrCode, RotateCw, Ticket } from 'lucide-react';
import type { BookingItem } from '../types';
import {
  canCancel,
  formatCountdown,
  formatDateTime,
  formatMoney,
  getCategoryCover,
  getCategoryStyle
} from '../utils/eventStatus';

interface TicketPass3DProps {
  booking: BookingItem;
  now: Date;
  busy: boolean;
  onCancel: (booking: BookingItem) => void;
}

/** 3D flippable booking pass with front summary stub and back holographic QR entry card. */
export function TicketPass3D({ booking, now, busy, onCancel }: TicketPass3DProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="perspective-1200">
      <div
        className={`preserve-3d relative transition-transform duration-500 ease-out ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* Front Face */}
        <article
          aria-hidden={flipped}
          className="backface-hidden flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg sm:flex-row"
        >
          {/* Left Category Stub Accent */}
          <div
            className={`flex w-full shrink-0 flex-row items-center justify-between bg-gradient-to-br ${getCategoryCover(
              booking.category || 'concert'
            )} px-5 py-3 text-white sm:w-32 sm:flex-col sm:justify-center sm:py-5 sm:text-center`}
          >
            <span className="font-mono text-xs font-bold tracking-widest opacity-90">{booking.eventCode}</span>
            <div className="my-1 hidden h-8 w-8 items-center justify-center rounded-full bg-white/20 sm:flex">
              <Ticket size={16} />
            </div>
            <span className="text-xs font-semibold opacity-90">#{String(booking.id).padStart(4, '0')}</span>
          </div>

          {/* Main Ticket Info */}
          <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {booking.category && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${getCategoryStyle(
                      booking.category
                    )}`}
                  >
                    {booking.category}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${
                    booking.status === 'cancelled'
                      ? 'bg-rose-50 text-rose-700 ring-rose-200'
                      : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  }`}
                >
                  {booking.status}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {formatCountdown(booking.startsAt, now)}
                </span>
              </div>

              <h2 className="font-display text-lg font-bold text-slate-900">{booking.eventName}</h2>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <MapPin size={13} className="text-rose-500" /> {booking.venue}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} className="text-indigo-500" /> Event starts: {formatDateTime(booking.startsAt)}
                </span>
              </div>
              <p className="text-xs text-slate-400">Booked on: {formatDateTime(booking.bookedAt)}</p>
            </div>

            {/* Right Tear-off Stub */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-slate-200 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-xs font-medium text-slate-500">{booking.tickets} ticket(s)</p>
                <p className="font-display text-xl font-extrabold text-slate-900">{formatMoney(booking.totalPrice)}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  aria-label="Show 3D QR pass"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <QrCode size={13} /> 3D Pass
                </button>
                {canCancel(booking, now) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onCancel(booking)}
                    className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    {busy ? 'Cancelling…' : 'Cancel'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>

        {/* Back Face (3D Flipped Pass) */}
        <div
          aria-hidden={!flipped}
          className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 p-5 text-white shadow-xl sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-4">
            {/* Stylized QR Entry Block */}
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white p-2 text-slate-900 shadow-inner">
              <QrCode size={56} strokeWidth={1.6} />
            </div>
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
                PASS #{String(booking.id).padStart(4, '0')} · {booking.eventCode}
              </p>
              <p className="font-display mt-1 text-lg font-bold">Verified Digital Entry Pass</p>
              <p className="text-xs text-indigo-200">
                Admit {booking.tickets} · {booking.venue}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Status: <span className="font-semibold capitalize text-white">{booking.status}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFlipped(false)}
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:mt-0"
          >
            <RotateCw size={13} /> Flip back
          </button>
        </div>
      </div>
    </div>
  );
}
