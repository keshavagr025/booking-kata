import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, LogOut, Radio, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
    isActive
      ? 'bg-slate-900 text-white shadow-sm'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export function Layout() {
  const { user, logout } = useAuth();
  const { status } = useRealtime();

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <NavLink to="/" className="font-display flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-rose-500 text-white shadow-md shadow-indigo-500/20">
                <Ticket size={18} />
              </span>
              <span>EventHub</span>
            </NavLink>

            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 md:inline-flex ${
                status === 'live'
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  : status === 'connecting'
                    ? 'bg-amber-50 text-amber-700 ring-amber-200'
                    : 'bg-slate-100 text-slate-500 ring-slate-200'
              }`}
              title="Real-time server stream status"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status === 'live'
                    ? 'animate-pulse bg-emerald-500'
                    : status === 'connecting'
                      ? 'animate-ping bg-amber-500'
                      : 'bg-slate-400'
                }`}
              />
              <Radio size={11} />
              {status === 'live' ? 'Live sync' : status === 'connecting' ? 'Syncing…' : 'Offline'}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-slate-50/90 p-1">
            <NavLink to="/" className={linkClass} end>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2.5 text-sm">
            <div className="hidden items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 shadow-sm sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-bold text-white">
                {initials}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="flex items-center gap-1 text-[10px] font-medium capitalize text-slate-500">
                  {user?.role === 'admin' && <ShieldCheck size={10} className="text-indigo-600" />}
                  {user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-5 text-center text-xs text-slate-500">
        <CalendarDays className="mr-1.5 inline h-3.5 w-3.5 text-indigo-600" />
        EventHub · Real-Time Event Ticket Booking System
      </footer>
    </div>
  );
}
