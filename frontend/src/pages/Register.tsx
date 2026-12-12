import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      await register(name, email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-200/70 lg:grid-cols-2">
        {/* Brand Showcase Panel */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-rose-500 via-violet-600 to-indigo-700 p-10 text-white lg:flex">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              Join EventHub
            </span>
            <h2 className="font-display mt-6 text-3xl font-extrabold leading-tight">
              Book your favorite shows in a couple of clicks.
            </h2>
            <p className="mt-3 text-sm text-indigo-100">
              Create your free account to explore live schedules, lock in tickets, and manage all reservations in one place.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              Zero hidden steps — instant digital ticket confirmation
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-300" />
              Search by name, venue, category, date &amp; price
            </li>
          </ul>
        </div>

        {/* Registration Form */}
        <form onSubmit={onSubmit} className="p-8 sm:p-10">
          <div className="mb-7 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-rose-500 text-white shadow-md shadow-indigo-500/20">
              <Ticket size={20} />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">Create account</h1>
              <p className="text-sm text-slate-500">Start booking upcoming events</p>
            </div>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Name
            <input
              required
              placeholder="Your full name"
              value={name}
              onChange={(change) => setName(change.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="mt-4 block text-sm font-semibold text-slate-700">
            Email
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(change) => setEmail(change.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <div className="mt-4">
            <label htmlFor="register-password" className="block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="At least 6 characters"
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
            {busy ? 'Creating…' : 'Register'}
          </button>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
