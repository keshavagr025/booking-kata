import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('guest@eventhub.com');
  const [password, setPassword] = useState('Guest@123');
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
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-amber-400 text-slate-950">
            <Ticket />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-white">Welcome back</h1>
            <p className="text-sm text-slate-400">Sign in to discover & book upcoming events</p>
          </div>
        </div>
        <label className="block text-sm text-slate-200">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(change) => setEmail(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-white"
          />
        </label>
        <label className="mt-4 block text-sm text-slate-200">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(change) => setPassword(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-white"
          />
        </label>
        {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-violet-500 py-2.5 font-semibold text-white hover:bg-violet-400 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Log in'}
        </button>
        <p className="mt-4 text-center text-sm text-slate-400">
          New here?{' '}
          <Link to="/register" className="text-amber-300 hover:underline">
            Create an account
          </Link>
        </p>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-300">
          <p className="font-medium text-slate-200">Quick demo credentials</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('guest@eventhub.com');
                setPassword('Guest@123');
                setError('');
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/70 px-2.5 py-1.5 hover:bg-white/10"
            >
              <UserIcon size={14} /> Use Guest
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@eventhub.com');
                setPassword('Admin@123');
                setError('');
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-400/20 bg-amber-500/10 px-2.5 py-1.5 text-amber-200 hover:bg-amber-500/20"
            >
              <ShieldCheck size={14} /> Use Admin
            </button>
          </div>
          <p className="mt-2 text-slate-400">
            Guest: guest@eventhub.com / Guest@123 · Admin: admin@eventhub.com / Admin@123
          </p>
        </div>
      </form>
    </div>
  );
}
