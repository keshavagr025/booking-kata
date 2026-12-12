import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-6 flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-slate-950 shadow-lg shadow-violet-500/25">
            <Ticket size={22} />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Create account</h1>
            <p className="text-sm text-slate-400">Book concerts, sports, theatre &amp; more</p>
          </div>
        </div>

        <label className="block text-sm font-medium text-slate-200">
          Name
          <input
            required
            value={name}
            onChange={(change) => setName(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 text-white"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-slate-200">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(change) => setEmail(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 text-white"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-slate-200">
          Password
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(change) => setPassword(change.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/90 px-3.5 py-2.5 text-white"
          />
        </label>

        {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-2.5 font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:from-violet-400 hover:to-indigo-400 disabled:opacity-60"
        >
          {busy ? 'Creating…' : 'Register'}
        </button>
        <p className="mt-4 text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-amber-300 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
