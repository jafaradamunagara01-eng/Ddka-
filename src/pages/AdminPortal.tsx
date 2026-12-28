import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Users,
  Wallet,
  FileText,
  ScrollText,
  Settings,
  Trash2,
  Printer,
} from 'lucide-react';
import {
  createStaff,
  deleteStaff,
  listFeeStructure,
  listPayments,
  listReportCards,
  listSections,
  listStaff,
  listStudents,
  listSubjects,
  listTestimonials,
  updateStaffPassword,
} from '../lib/data';
import { formatCurrency, formatDate, todayISO } from '../lib/format';
import {
  CLASS_LEVELS,
  CURRENT_SESSION,
  TERMS,
  type FeePayment,
  type ReportCard,
  type Student,
} from '../lib/types';
import {
  BackHomeButton,
  btnDanger,
  btnPrimary,
  btnSecondary,
  EmptyState,
  Field,
  inputClass,
  LogoutButton,
  Spinner,
  StatCard,
  TopBar,
} from '../components/ui';
import { supabase } from '../lib/supabase';
import { PrintableReceipt, PrintableReport } from './StudentPortal';
import type { Staff, Section } from '../lib/types';

interface Props {
  staff: Staff | null;
  onLogout: () => void;
}

type Tab = 'students' | 'payments' | 'results' | 'testimonials' | 'staff' | 'settings';

export default function AdminPortal({ staff, onLogout }: Props) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('students');

  useEffect(() => {
    if (!staff) navigate('/admin');
  }, [staff, navigate]);
  if (!staff) return null;

  const tabs: [Tab, string, JSX.Element][] = [
    ['students', 'Students', <Users key="i" className="h-4 w-4" />],
    ['payments', 'Fee Payments', <Wallet key="i" className="h-4 w-4" />],
    ['results', 'Results', <FileText key="i" className="h-4 w-4" />],
    ['testimonials', 'Testimonials', <ScrollText key="i" className="h-4 w-4" />],
    ['staff', 'Staff', <Users key="i" className="h-4 w-4" />],
    ['settings', 'Fee Settings', <Settings key="i" className="h-4 w-4" />],
  ];

  return (
    <div className="min-h-screen">
      <TopBar title="Staff & Admin Portal" subtitle={`${staff.full_name} · ${staff.role}`}>
        <BackHomeButton />
        <LogoutButton onLogout={onLogout} />
      </TopBar>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map(([key, label, icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition-colors ${
                tab === key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {tab === 'students' && <StudentsTab />}
        {tab === 'payments' && <PaymentsTab />}
        {tab === 'results' && <ResultsTab />}
        {tab === 'testimonials' && <TestimonialsTab />}
        {tab === 'staff' && <StaffTab />}
        {tab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}

function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function StudentsTab() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    reg_number: '',
    class_admitted: 'JSS1',
    section_code: '',
    admission_date: todayISO(),
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [s, sec] = await Promise.all([listStudents(), listSections()]);
      setStudents(s);
      setSections(sec);
    } catch (err) {
      console.error(err);
      setError('Could not load students.');
      setStudents([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.from('students').insert({
        full_name: form.full_name,
        reg_number: form.reg_number,
        class_admitted: form.class_admitted,
        section_code: form.section_code || null,
        admission_date: form.admission_date || null,
      });
      if (err) throw err;
      setForm({ ...form, full_name: '', reg_number: '' });
      setShowForm(false);
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not add student.';
      setError(msg.includes('duplicate') ? 'That registration number is already in use.' : msg);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s: Student) => {
    if (!window.confirm(`Delete ${s.full_name} and all their payments, results and testimonials?`)) return;
    const { error: err } = await supabase.from('students').delete().eq('id', s.id);
    if (err) {
      window.alert('Could not delete student.');
      return;
    }
    await load();
  };

  if (!students) return <Spinner />;

  return (
    <Card
      title={`Enrolled students (${students.length})`}
      action={
        <button onClick={() => setShowForm((v) => !v)} className={btnPrimary}>
          <Plus className="h-4 w-4" /> Add student
        </button>
      }
    >
      {error && <div className="mb-4"><EmptyState icon={null} title={error} /></div>}
      {showForm && (
        <form onSubmit={add} className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <Field label="Full name">
            <input className={inputClass} required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </Field>
          <Field label="Registration number">
            <input className={inputClass} required placeholder="DKA/2025/0142" value={form.reg_number} onChange={(e) => setForm({ ...form, reg_number: e.target.value })} />
          </Field>
          <Field label="Class admitted">
            <select className={inputClass} value={form.class_admitted} onChange={(e) => setForm({ ...form, class_admitted: e.target.value })}>
              {CLASS_LEVELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Section">
            <select className={inputClass} value={form.section_code} onChange={(e) => setForm({ ...form, section_code: e.target.value })}>
              <option value="">— None —</option>
              {sections.map((s) => (
                <option key={s.id} value={s.code}>{s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Admission date">
            <input type="date" className={inputClass} value={form.admission_date} onChange={(e) => setForm({ ...form, admission_date: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <button className={btnPrimary + ' w-full'} disabled={busy}>
              {busy ? 'Saving…' : 'Save student'}
            </button>
          </div>
        </form>
      )}

      {students.length === 0 ? (
        <EmptyState icon={<Users className="h-8 w-8" />} title="No students yet" hint="Use “Add student” to enrol the first one." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-200">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Reg No</th>
                <th className="py-2 pr-4">Class</th>
                <th className="py-2 pr-4">Section</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-slate-800">{s.full_name}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{s.reg_number}</td>
                  <td className="py-2.5 pr-4">{s.class_admitted}</td>
                  <td className="py-2.5 pr-4">{s.section_code ?? '—'}</td>
                  <td className="py-2.5 pr-4">{s.status}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => remove(s)} className={btnDanger}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function PaymentsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<FeePayment[] | null>(null);
  const [form, setForm] = useState({ student_id: '', amount_paid: '', term: TERMS[0], payment_date: todayISO(), notes: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [printPayment, setPrintPayment] = useState<FeePayment | null>(null);
  const [printStudent, setPrintStudent] = useState<Student | null>(null);

  const load = async () => {
    try {
      const [s, p] = await Promise.all([listStudents(), listPayments()]);
      setStudents(s);
      setPayments(p);
    } catch (err) {
      console.error(err);
      setError('Could not load payments.');
      setPayments([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.from('fee_payments').insert({
        student_id: form.student_id,
        amount_paid: Number(form.amount_paid),
        academic_session: CURRENT_SESSION,
        term: form.term,
        payment_date: form.payment_date,
        notes: form.notes || null,
      });
      if (err) throw err;
      setForm({ ...form, amount_paid: '', notes: '' });
      await load();
    } catch (err) {
      console.error(err);
      setError('Could not record payment. Check the amount and try again.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!printPayment) return;
    const t = setTimeout(() => {
      window.print();
      setPrintPayment(null);
    }, 100);
    return () => clearTimeout(t);
  }, [printPayment]);

  if (!payments) return <Spinner />;

  const total = payments.reduce((s, p) => s + Number(p.amount_paid), 0);

  return (
    <div className="space-y-6">
      {printPayment && printStudent && <PrintableReceipt student={printStudent} payment={printPayment} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label={`Collected (${CURRENT_SESSION})`} value={formatCurrency(total)} tone="success" />
        <StatCard label="Payments recorded" value={String(payments.length)} />
      </div>

      <Card title="Record a payment">
        {error && <div className="mb-3"><EmptyState icon={null} title={error} /></div>}
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Student">
            <select required className={inputClass} value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
              <option value="">Select student…</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.reg_number})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount paid (₦)">
            <input required type="number" min="1" step="0.01" className={inputClass} value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} />
          </Field>
          <Field label="Term">
            <select className={inputClass} value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
              {TERMS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Payment date">
            <input type="date" required className={inputClass} value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
          </Field>
          <Field label="Notes (optional)">
            <input className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <button className={btnPrimary + ' w-full'} disabled={busy}>
              {busy ? 'Saving…' : 'Record payment'}
            </button>
          </div>
        </form>
      </Card>

      <Card title={`Payment history (${payments.length})`}>
        {payments.length === 0 ? (
          <EmptyState icon={<Wallet className="h-8 w-8" />} title="No payments recorded yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-200">
                  <th className="py-2 pr-4">Receipt</th>
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Term</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const s = students.find((x) => x.id === p.student_id);
                  return (
                    <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.receipt_number}</td>
                      <td className="py-2.5 pr-4 font-semibold text-slate-800">{s?.full_name ?? '—'}</td>
                      <td className="py-2.5 pr-4 font-semibold text-emerald-700">{formatCurrency(Number(p.amount_paid))}</td>
                      <td className="py-2.5 pr-4">{formatDate(p.payment_date)}</td>
                      <td className="py-2.5 pr-4">{p.term ?? '—'}</td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => {
                            if (s) {
                              setPrintStudent(s);
                              setPrintPayment(p);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                        >
                          <Printer className="h-4 w-4" /> Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function ResultsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [reports, setReports] = useState<ReportCard[] | null>(null);
  const [form, setForm] = useState({
    student_id: '',
    term: TERMS[0],
    total_score: '',
    average: '',
    position: '',
    remarks: '',
  });
  const [subjectLines, setSubjectLines] = useState([{ subject_name: '', score: '' }]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [printTarget, setPrintTarget] = useState<
    { report: ReportCard; student: Student; subjects: { subject_name: string; score: number | null }[] } | null
  >(null);

  const load = async () => {
    try {
      const [s, r] = await Promise.all([listStudents(), listReportCards()]);
      setStudents(s);
      setReports(r);
    } catch (err) {
      console.error(err);
      setError('Could not load results.');
      setReports([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const student = students.find((s) => s.id === form.student_id);
      if (!student) throw new Error('Select a student');
      const { data, error: err } = await supabase
        .from('report_cards')
        .insert({
          student_id: student.id,
          academic_session: CURRENT_SESSION,
          term: form.term,
          class_admitted: student.class_admitted,
          total_score: form.total_score ? Number(form.total_score) : null,
          average: form.average ? Number(form.average) : null,
          position: form.position ? Number(form.position) : null,
          remarks: form.remarks || null,
          published: true,
        })
        .select('id')
        .single();
      if (err) throw err;
      const lines = subjectLines.filter((l) => l.subject_name.trim());
      if (lines.length) {
        const { error: serr } = await supabase.from('report_card_subjects').insert(
          lines.map((l) => ({
            report_card_id: data.id,
            subject_name: l.subject_name,
            score: l.score ? Number(l.score) : null,
          })),
        );
        if (serr) throw serr;
      }
      setForm({ ...form, total_score: '', average: '', position: '', remarks: '' });
      setSubjectLines([{ subject_name: '', score: '' }]);
      await load();
    } catch (err) {
      console.error(err);
      setError('Could not save the report card. Check the entries and try again.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!printTarget) return;
    const t = setTimeout(() => {
      window.print();
      setPrintTarget(null);
    }, 100);
    return () => clearTimeout(t);
  }, [printTarget]);

  if (!reports) return <Spinner />;

  return (
    <div className="space-y-6">
      {printTarget && <PrintableReport student={printTarget.student} report={printTarget.report} subjects={printTarget.subjects} />}

      <Card title="Publish a report card">
        {error && <div className="mb-3"><EmptyState icon={null} title={error} /></div>}
        <form onSubmit={add} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Student">
              <select required className={inputClass} value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                <option value="">Select student…</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.reg_number})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Term">
              <select className={inputClass} value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })}>
                {TERMS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Total score">
              <input type="number" step="0.1" className={inputClass} value={form.total_score} onChange={(e) => setForm({ ...form, total_score: e.target.value })} />
            </Field>
            <Field label="Average (%)">
              <input type="number" step="0.1" className={inputClass} value={form.average} onChange={(e) => setForm({ ...form, average: e.target.value })} />
            </Field>
            <Field label="Position">
              <input type="number" className={inputClass} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
            </Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Remarks">
                <input className={inputClass} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
              </Field>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-3">Subject scores</p>
            <div className="space-y-2">
              {subjectLines.map((line, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    placeholder="Subject name"
                    className={inputClass + ' flex-1'}
                    value={line.subject_name}
                    onChange={(e) => {
                      const next = [...subjectLines];
                      next[i] = { ...line, subject_name: e.target.value };
                      setSubjectLines(next);
                    }}
                  />
                  <input
                    placeholder="Score"
                    type="number"
                    step="0.1"
                    className={inputClass + ' w-28'}
                    value={line.score}
                    onChange={(e) => {
                      const next = [...subjectLines];
                      next[i] = { ...line, score: e.target.value };
                      setSubjectLines(next);
                    }}
                  />
                  {subjectLines.length > 1 && (
                    <button type="button" onClick={() => setSubjectLines(subjectLines.filter((_, j) => j !== i))} className={btnDanger}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setSubjectLines([...subjectLines, { subject_name: '', score: '' }])} className={btnSecondary + ' mt-3'}>
              <Plus className="h-4 w-4" /> Add subject
            </button>
          </div>

          <button className={btnPrimary} disabled={busy}>
            {busy ? 'Saving…' : 'Publish report card'}
          </button>
        </form>
      </Card>

      <Card title={`Published report cards (${reports.length})`}>
        {reports.length === 0 ? (
          <EmptyState icon={<FileText className="h-8 w-8" />} title="No report cards yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-200">
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Session</th>
                  <th className="py-2 pr-4">Term</th>
                  <th className="py-2 pr-4">Average</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => {
                  const s = students.find((x) => x.id === r.student_id);
                  return (
                    <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-semibold text-slate-800">{s?.full_name ?? '—'}</td>
                      <td className="py-2.5 pr-4">{r.academic_session}</td>
                      <td className="py-2.5 pr-4">{r.term}</td>
                      <td className="py-2.5 pr-4">{r.average != null ? `${r.average}%` : '—'}</td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={async () => {
                            if (!s) return;
                            const subs = await listSubjects(r.id);
                            setPrintTarget({ report: r, student: s, subjects: subs });
                          }}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                        >
                          <Printer className="h-4 w-4" /> Print
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function TestimonialsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [items, setItems] = useState<{ id: string; student_id: string; academic_session: string; content: string }[] | null>(null);
  const [form, setForm] = useState({ student_id: '', content: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [s, t] = await Promise.all([listStudents(), listTestimonials()]);
      setStudents(s);
      setItems(t);
    } catch (err) {
      console.error(err);
      setError('Could not load testimonials.');
      setItems([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.from('testimonials').insert({
        student_id: form.student_id,
        academic_session: CURRENT_SESSION,
        content: form.content,
        created_by: null,
      });
      if (err) throw err;
      setForm({ student_id: '', content: '' });
      await load();
    } catch (err) {
      console.error(err);
      setError('Could not save testimonial.');
    } finally {
      setBusy(false);
    }
  };

  if (!items) return <Spinner />;

  return (
    <div className="space-y-6">
      <Card title="Issue a testimonial">
        {error && <div className="mb-3"><EmptyState icon={null} title={error} /></div>}
        <form onSubmit={add} className="space-y-3">
          <Field label="Student">
            <select required className={inputClass} value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
              <option value="">Select student…</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.reg_number})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Testimonial text">
            <textarea required rows={4} className={inputClass} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </Field>
          <button className={btnPrimary} disabled={busy}>
            {busy ? 'Saving…' : 'Issue testimonial'}
          </button>
        </form>
      </Card>

      <Card title={`Issued testimonials (${items.length})`}>
        {items.length === 0 ? (
          <EmptyState icon={<ScrollText className="h-8 w-8" />} title="None issued yet" />
        ) : (
          <ul className="space-y-3">
            {items.map((t) => {
              const s = students.find((x) => x.id === t.student_id);
              return (
                <li key={t.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-800">
                    {s?.full_name ?? '—'} <span className="text-xs font-normal text-slate-400">· {t.academic_session}</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{t.content}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StaffTab() {
  const [staff, setStaff] = useState<{ id: string; username: string; full_name: string; phone_number: string | null; role: string; is_active: boolean }[] | null>(null);
  const [form, setForm] = useState({ full_name: '', username: '', password: '', phone_number: '', role: 'teacher' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setStaff(await listStaff());
    } catch (err) {
      console.error(err);
      setError('Could not load staff.');
      setStaff([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createStaff({
        username: form.username,
        password: form.password,
        full_name: form.full_name,
        phone_number: form.phone_number || null,
        role: form.role,
      });
      setForm({ full_name: '', username: '', password: '', phone_number: '', role: 'teacher' });
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not add staff.';
      setError(msg.includes('duplicate') ? 'That username is taken.' : msg);
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (id: string) => {
    const pw = window.prompt('New password (min 4 characters)');
    if (!pw || pw.length < 4) return;
    try {
      await updateStaffPassword(id, pw);
      window.alert('Password updated.');
    } catch {
      window.alert('Could not update password.');
    }
  };

  const remove = async (s: { id: string; full_name: string }) => {
    if (!window.confirm(`Remove ${s.full_name} from staff?`)) return;
    try {
      await deleteStaff(s.id);
      await load();
    } catch {
      window.alert('Could not remove staff.');
    }
  };

  if (!staff) return <Spinner />;

  return (
    <div className="space-y-6">
      <Card title="Add staff member">
        {error && <div className="mb-3"><EmptyState icon={null} title={error} /></div>}
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Full name">
            <input required className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </Field>
          <Field label="Username">
            <input required className={inputClass} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </Field>
          <Field label="Password">
            <input required type="password" minLength={4} className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label="Phone number">
            <input className={inputClass} value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
          </Field>
          <Field label="Role">
            <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
              <option value="bursary">Bursary</option>
            </select>
          </Field>
          <div className="flex items-end">
            <button className={btnPrimary + ' w-full'} disabled={busy}>
              {busy ? 'Saving…' : 'Add staff'}
            </button>
          </div>
        </form>
      </Card>

      <Card title={`Staff members (${staff.length})`}>
        {staff.length === 0 ? (
          <EmptyState icon={<Users className="h-8 w-8" />} title="No staff yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-200">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Username</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-semibold text-slate-800">{s.full_name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{s.username}</td>
                    <td className="py-2.5 pr-4 capitalize">{s.role}</td>
                    <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                      <button onClick={() => resetPassword(s.id)} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                        Reset password
                      </button>
                      <button onClick={() => remove(s)} className={btnDanger}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function SettingsTab() {
  const [rows, setRows] = useState<{ id: string; class_admitted: string; academic_session: string; amount: number }[] | null>(null);
  const [form, setForm] = useState({ class_admitted: 'JSS1', academic_session: CURRENT_SESSION, amount: '' });
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setRows(await listFeeStructure());
    } catch (err) {
      console.error(err);
      setError('Could not load fee settings.');
      setRows([]);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const { error: err } = await supabase.from('fee_structure').insert({
        class_admitted: form.class_admitted,
        academic_session: form.academic_session,
        amount: Number(form.amount),
      });
      if (err) throw err;
      setForm({ ...form, amount: '' });
      await load();
    } catch (err) {
      console.error(err);
      setError('Could not save fee. A fee for that class and session may already exist.');
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Remove this fee entry?')) return;
    const { error: err } = await supabase.from('fee_structure').delete().eq('id', id);
    if (err) {
      window.alert('Could not remove fee.');
      return;
    }
    await load();
  };

  if (!rows) return <Spinner />;

  return (
    <div className="space-y-6">
      <Card title="Set fees per class and session">
        {error && <div className="mb-3"><EmptyState icon={null} title={error} /></div>}
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Class">
            <select className={inputClass} value={form.class_admitted} onChange={(e) => setForm({ ...form, class_admitted: e.target.value })}>
              {CLASS_LEVELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Session">
            <input className={inputClass} placeholder="2025/2026" value={form.academic_session} onChange={(e) => setForm({ ...form, academic_session: e.target.value })} />
          </Field>
          <Field label="Amount (₦)">
            <input required type="number" min="0" className={inputClass} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <button className={btnPrimary + ' w-full'}>Save fee</button>
          </div>
        </form>
      </Card>

      <Card title={`Current fee structure (${rows.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-200">
                <th className="py-2 pr-4">Class</th>
                <th className="py-2 pr-4">Session</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-slate-800">{r.class_admitted}</td>
                  <td className="py-2.5 pr-4">{r.academic_session}</td>
                  <td className="py-2.5 pr-4 font-semibold">{formatCurrency(Number(r.amount))}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => remove(r.id)} className={btnDanger}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
