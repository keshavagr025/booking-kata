import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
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
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-amber-400 text-slate-950">
            <Ticket />
          </span>
          <div>
            <h1 className="text-2xl font-bold">Welcome back</h1>
            <p className="text-sm text-slate-400">Sign in to book your next event</p>
          </div>
        </div>
        <label className="block text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(change) => setEmail(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
          />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(change) => setPassword(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
          />
        </label>
        {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-violet-500 py-2.5 font-semibold hover:bg-violet-400 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Log in'}
        </button>
        <p className="mt-4 text-center text-sm text-slate-400">
          New here?{' '}
          <Link to="/register" className="text-amber-300 hover:underline">
            Create an account
          </Link>
        </p>
        <p className="mt-6 rounded-xl bg-white/5 p-3 text-xs text-slate-400">
          Demo admin: admin@eventhub.com / Admin@123
        </p>
      </form>
    </div>
  );
}
