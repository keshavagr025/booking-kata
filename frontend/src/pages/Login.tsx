import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Radio, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('guest@eventhub.com');
  const [password, setPassword] = useState('Guest@123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      const from = (location.state as { from?: string } | null)?.from || '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-200/70 lg:grid-cols-2">
        {/* Brand Showcase Panel */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-500 p-10 text-white lg:flex">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Radio size={12} className="animate-pulse text-emerald-300" />
              Real-time Ticket Inventory
            </div>
            <h2 className="font-display mt-6 text-3xl font-extrabold leading-tight">
              Your front-row pass to unforgettable live events.
            </h2>
            <p className="mt-3 text-sm text-indigo-100">
              Browse concerts, conferences, sports, and theatre with live seat syncing and instant ticket management.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              Live seat counts synced across all open sessions
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              Instant confirmation &amp; digital booking passes
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              Flexible pre-event cancellation with automatic seat return
            </li>
          </ul>
        </div>

        {/* Auth Form Panel */}
        <form onSubmit={onSubmit} className="p-8 sm:p-10">
          <div className="mb-7 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-rose-500 text-white shadow-md shadow-indigo-500/20">
              <Ticket size={20} />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">Welcome back</h1>
              <p className="text-sm text-slate-500">Sign in to EventHub</p>
            </div>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(change) => setEmail(change.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>

          <div className="mt-4">
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(change) => setPassword(change.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 pr-10 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide characters' : 'Reveal characters'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-2xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {busy ? 'Signing in…' : 'Log in'}
          </button>

          <p className="mt-5 text-center text-sm text-slate-500">
            New to EventHub?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Quick demo credentials</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('guest@eventhub.com');
                  setPassword('Guest@123');
                  setError('');
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 shadow-sm hover:bg-slate-100"
              >
                <UserIcon size={13} /> Use Guest
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@eventhub.com');
                  setPassword('Admin@123');
                  setError('');
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <ShieldCheck size={13} /> Use Admin
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Guest: guest@eventhub.com / Guest@123 · Admin: admin@eventhub.com / Admin@123
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
