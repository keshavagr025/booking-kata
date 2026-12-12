import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, LogOut, Radio, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
    isActive
      ? 'bg-gradient-to-r from-violet-500/25 to-cyan-500/20 text-white ring-1 ring-white/20 shadow-sm'
      : 'text-slate-300 hover:bg-white/5 hover:text-white'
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
      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <NavLink to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-slate-950 shadow-lg shadow-violet-500/25">
                <Ticket size={18} />
              </span>
              <span>EventHub</span>
            </NavLink>

            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 md:inline-flex ${
                status === 'live'
                  ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30'
                  : status === 'connecting'
                    ? 'bg-amber-500/10 text-amber-300 ring-amber-500/30'
                    : 'bg-white/5 text-slate-400 ring-white/10'
              }`}
              title="Real-time server stream status"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status === 'live'
                    ? 'animate-pulse bg-emerald-400'
                    : status === 'connecting'
                      ? 'animate-ping bg-amber-400'
                      : 'bg-slate-500'
                }`}
              />
              <Radio size={11} />
              {status === 'live' ? 'Live sync' : status === 'connecting' ? 'Syncing…' : 'Offline'}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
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
            <div className="hidden items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1.5 pr-3 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-xs font-bold text-white">
                {initials}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-white">{user?.name}</p>
                <p className="flex items-center gap-1 text-[10px] capitalize text-slate-400">
                  {user?.role === 'admin' && <ShieldCheck size={10} className="text-amber-300" />}
                  {user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 bg-slate-950/50 px-4 py-5 text-center text-xs text-slate-500">
        <CalendarDays className="mr-1.5 inline h-3.5 w-3.5 text-violet-400" />
        EventHub Real-Time Ticket Booking · Incubyte TDD Kata
      </footer>
    </div>
  );
}
