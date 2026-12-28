import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogIn, ArrowLeft } from 'lucide-react';
import { verifyStaffPassword } from '../lib/data';
import type { Staff } from '../lib/types';
import { btnPrimary, ErrorBox, Field, inputClass } from '../components/ui';

export default function AdminLogin({ onLogin }: { onLogin: (s: Staff) => void }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const staff = await verifyStaffPassword(username, password);
      if (!staff) {
        setError('Incorrect username or password, or the account is inactive.');
        return;
      }
      onLogin(staff);
      navigate('/admin/portal');
    } catch (err) {
      console.error(err);
      setError('Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-6 py-6 text-center">
          <div className="mx-auto h-14 w-14 rounded-xl bg-white/10 flex items-center justify-center">
            <ShieldCheck className="h-7 w-7 text-white" />
          </div>
          <h1 className="mt-3 text-white font-bold text-lg">Staff & Admin Portal</h1>
          <p className="text-slate-400 text-sm">Authorised personnel only</p>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {error && <ErrorBox message={error} />}
          <Field label="Username">
            <input
              className={inputClass}
              placeholder="Your staff username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              className={inputClass}
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <button type="submit" className={btnPrimary + ' w-full'} disabled={busy}>
            <LogIn className="h-4 w-4" /> {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="border-t border-slate-100 px-6 py-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 font-medium"
          >
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}
