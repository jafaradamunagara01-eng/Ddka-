import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, LogIn, ArrowLeft } from 'lucide-react';
import { findStudentByRegNumber } from '../lib/data';
import type { Student } from '../lib/types';
import { btnPrimary, ErrorBox, Field, inputClass, Logo } from '../components/ui';

export default function StudentLogin({ onLogin }: { onLogin: (s: Student) => void }) {
  const navigate = useNavigate();
  const [regNumber, setRegNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!regNumber.trim()) {
      setError('Please enter your registration number.');
      return;
    }
    setBusy(true);
    try {
      const student = await findStudentByRegNumber(regNumber);
      if (!student) {
        setError('No student found with that registration number. Please check with the school office.');
        return;
      }
      onLogin(student);
      navigate('/student/portal');
    } catch (err) {
      setError('Something went wrong while looking up your record. Please try again.');
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-brand-900 px-6 py-6 text-center">
          <div className="mx-auto h-14 w-14 rounded-xl bg-white/10 flex items-center justify-center">
            <GraduationCap className="h-7 w-7 text-white" />
          </div>
          <h1 className="mt-3 text-white font-bold text-lg">Student Portal</h1>
          <p className="text-brand-200 text-sm">Sign in with your registration number</p>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {error && <ErrorBox message={error} />}
          <Field label="Registration number">
            <input
              className={inputClass}
              placeholder="e.g. DKA/2025/0142"
              value={regNumber}
              onChange={(e) => setRegNumber(e.target.value)}
              autoFocus
            />
          </Field>
          <button type="submit" className={btnPrimary + ' w-full'} disabled={busy}>
            <LogIn className="h-4 w-4" /> {busy ? 'Checking…' : 'Enter portal'}
          </button>
          <p className="text-xs text-slate-400 text-center leading-relaxed">
            Your registration number is on your admission letter. Contact the school office if you
            have lost it.
          </p>
        </form>

        <div className="border-t border-slate-100 px-6 py-4 flex items-center justify-between text-sm">
          <Link to="/" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          <Link to="/admin" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium">
            Staff login
          </Link>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-2 text-slate-400">
        <Logo className="h-6 w-6" />
        <span className="text-sm">Darul Knowledge Academy</span>
      </div>
    </div>
  );
}
