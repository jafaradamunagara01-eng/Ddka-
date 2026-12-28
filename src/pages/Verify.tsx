import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldX, ArrowLeft, Search, GraduationCap } from 'lucide-react';
import { listPayments, listReportCards, listStudents, listStaff } from '../lib/data';
import { formatCurrency, formatDate } from '../lib/format';
import type { FeePayment, ReportCard, Staff, Student } from '../lib/types';
import { Spinner } from '../components/ui';

type Mode = 'student' | 'receipt' | 'report' | 'staff' | 'unknown';

interface Result {
  mode: Mode;
  title: string;
  subtitle: string;
  rows: [string, string][];
}

export default function Verify() {
  const [mode, setMode] = useState<Mode>('student');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'valid' | 'invalid'>('idle');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (m: Mode, q: string) => {
    setStatus('loading');
    setError(null);
    setResult(null);
    try {
      if (m === 'student') {
        const students = await listStudents();
        const s = students.find((x) => x.reg_number.toLowerCase() === q.trim().toLowerCase());
        if (!s) return setStatus('invalid');
        setResult({
          mode,
          title: s.full_name,
          subtitle: 'Currently enrolled student',
          rows: [
            ['Registration number', s.reg_number],
            ['Class', s.class_admitted],
            ['Section', s.section_code ?? '—'],
            ['Status', s.status],
            ['Admitted on', formatDate(s.admission_date)],
          ],
        });
        return setStatus('valid');
      }

      if (m === 'receipt') {
        const payments = await listPayments();
        const p = payments.find((x) => (x.receipt_number ?? '').toLowerCase() === q.trim().toLowerCase());
        if (!p) return setStatus('invalid');
        const students = await listStudents();
        const s = students.find((x) => x.id === p.student_id);
        setResult({
          mode,
          title: `Receipt ${p.receipt_number}`,
          subtitle: 'Genuine school fee receipt',
          rows: [
            ['Student', s?.full_name ?? '—'],
            ['Reg number', s?.reg_number ?? '—'],
            ['Amount paid', formatCurrency(Number(p.amount_paid))],
            ['Session', p.academic_session],
            ['Term', p.term ?? '—'],
            ['Payment date', formatDate(p.payment_date)],
          ],
        });
        return setStatus('valid');
      }

      if (m === 'report') {
        const reports = await listReportCards();
        const r = reports.find((x) => x.id === q.trim());
        if (!r) return setStatus('invalid');
        const students = await listStudents();
        const s = students.find((x) => x.id === r.student_id);
        setResult({
          mode,
          title: s?.full_name ?? 'Report card',
          subtitle: `Report card · ${r.term} · ${r.academic_session}`,
          rows: [
            ['Class', r.class_admitted],
            ['Total score', String(r.total_score ?? '—')],
            ['Average', r.average != null ? `${r.average}%` : '—'],
            ['Position', r.position != null ? String(r.position) : '—'],
            ['Published', r.published ? 'Yes' : 'No'],
          ],
        });
        return setStatus('valid');
      }

      if (m === 'staff') {
        const staff = await listStaff();
        const t = staff.find((x) => x.username.toLowerCase() === q.trim().toLowerCase());
        if (!t) return setStatus('invalid');
        setResult({
          mode,
          title: t.full_name,
          subtitle: 'Verified staff member',
          rows: [
            ['Username', t.username],
            ['Role', t.role],
            ['Phone', t.phone_number ?? '—'],
            ['Status', t.is_active ? 'Active' : 'Inactive'],
          ],
        });
        return setStatus('valid');
      }
    } catch (err) {
      console.error(err);
      setError('Verification failed. Please try again.');
    }
    setStatus('invalid');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    run(mode, query);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-emerald-900 py-8 text-center text-white no-print">
        <GraduationCap className="mx-auto h-10 w-10" />
        <h1 className="mt-2 text-xl font-bold uppercase tracking-wide">Document Verification</h1>
        <p className="text-emerald-200 text-sm">Darul Knowledge Academy</p>
      </div>

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-10 no-print">
        <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <p className="text-sm font-semibold text-slate-700">What do you want to verify?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  ['student', 'Student record'],
                  ['receipt', 'Fee receipt'],
                  ['report', 'Report card ID'],
                  ['staff', 'Staff member'],
                ] as [Mode, string][]
              ).map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => {
                    setMode(key);
                    setStatus('idle');
                  }}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold border transition-colors ${
                    mode === key
                      ? 'bg-emerald-800 text-white border-emerald-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
              {mode === 'report' ? 'Report card ID from the document' : mode === 'receipt' ? 'Receipt number' : mode === 'staff' ? 'Staff username' : 'Registration number'}
            </span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              placeholder={mode === 'report' ? 'e.g. 3f2a…' : mode === 'receipt' ? 'e.g. DKA-0001' : mode === 'staff' ? 'e.g. amal' : 'e.g. DKA/2025/0142'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors"
          >
            <Search className="h-4 w-4" /> Verify
          </button>
        </form>

        {status === 'loading' && <div className="mt-6"><Spinner label="Verifying record…" /></div>}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {status === 'invalid' && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <ShieldX className="mx-auto h-12 w-12 text-red-500" />
            <h2 className="mt-2 font-black text-slate-900 text-lg">Not verified</h2>
            <p className="mt-1 text-sm text-red-700">
              This record does not match any document issued by the school. It may be forged or
              mistyped — check the details and try again.
            </p>
          </div>
        )}

        {status === 'valid' && result && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-white shadow-sm overflow-hidden">
            <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              <p className="font-bold text-emerald-800 text-sm uppercase tracking-wide">Verified authentic</p>
            </div>
            <div className="p-6">
              <h2 className="text-lg font-black text-slate-900">{result.title}</h2>
              <p className="text-sm text-slate-500">{result.subtitle}</p>
              <dl className="mt-4 divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {result.rows.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-semibold text-slate-800 text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-slate-400">
                Verified at {new Date().toLocaleString()}
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:underline">
            <ArrowLeft className="h-4 w-4" /> Return to school website
          </Link>
        </div>
      </main>
    </div>
  );
}
