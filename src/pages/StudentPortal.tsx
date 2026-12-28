import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  FileText,
  Printer,
  Info,
  User,
  FolderOpen,
  ScrollText,
} from 'lucide-react';
import { listFeeStructure, listPayments, listReportCards, listSubjects, listTestimonials } from '../lib/data';
import { formatCurrency, formatDate } from '../lib/format';
import { CURRENT_SESSION, type FeePayment, type ReportCard, type ReportCardSubject, type Student } from '../lib/types';
import {
  BackHomeButton,
  EmptyState,
  ErrorBox,
  LogoutButton,
  Spinner,
  StatCard,
  TopBar,
} from '../components/ui';

interface Props {
  student: Student | null;
  onLogout: () => void;
}

type Tab = 'fees' | 'results' | 'testimonials';

export default function StudentPortal({ student, onLogout }: Props) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('fees');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [reports, setReports] = useState<ReportCard[]>([]);
  const [subjects, setSubjects] = useState<Record<string, ReportCardSubject[]>>({});
  const [testimonials, setTestimonials] = useState<{ id: string; academic_session: string; content: string }[]>([]);
  const [printing, setPrinting] = useState<'receipt' | 'report' | 'testimonial' | null>(null);
  const [printPayment, setPrintPayment] = useState<FeePayment | null>(null);
  const [printReport, setPrintReport] = useState<ReportCard | null>(null);
  const [printTestimonial, setPrintTestimonial] = useState<{ id: string; academic_session: string; content: string } | null>(null);

  useEffect(() => {
    if (!student) return;
    (async () => {
      try {
        const [p, r, t] = await Promise.all([
          listPayments(student.id),
          listReportCards(student.id),
          listTestimonials(student.id),
        ]);
        setPayments(p);
        setReports(r.filter((x) => x.published));
        setTestimonials(t);
        const subj: Record<string, ReportCardSubject[]> = {};
        await Promise.all(
          r
            .filter((x) => x.published)
            .map(async (x) => {
              subj[x.id] = await listSubjects(x.id);
            }),
        );
        setSubjects(subj);
      } catch (err) {
        console.error(err);
        setError('We could not load your records. Please refresh and try again.');
      } finally {
        setLoading(false);
      }
    })();
  }, [student]);

  const totalPaid = useMemo(
    () => payments.reduce((s, p) => s + Number(p.amount_paid), 0),
    [payments],
  );

  const [due, setDue] = useState<number>(0);
  useEffect(() => {
    if (!student) return;
    listFeeStructure()
      .then((rows) => {
        const match = rows.find(
          (r) => r.class_admitted === student.class_admitted && r.academic_session === CURRENT_SESSION,
        );
        setDue(match ? Number(match.amount) : 0);
      })
      .catch(() => setDue(0));
  }, [student]);

  const balance = Math.max(0, due - totalPaid);

  if (!student) {
    navigate('/student');
    return null;
  }

  const doPrint = (kind: 'receipt' | 'report' | 'testimonial') => {
    setPrinting(kind);
    setTimeout(() => {
      window.print();
      setPrinting(null);
    }, 100);
  };

  return (
    <div className="min-h-screen">
      <div className="no-print">
        <TopBar title="Student Portal" subtitle={student.full_name}>
          <BackHomeButton />
          <LogoutButton onLogout={onLogout} />
        </TopBar>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="print:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex items-center gap-4">
          {student.passport_url ? (
            <img src={student.passport_url} alt="" className="h-16 w-16 rounded-xl object-cover border border-slate-200" />
          ) : (
            <div className="h-16 w-16 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <User className="h-7 w-7" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-lg font-bold text-slate-900">{student.full_name}</h1>
            <p className="text-sm text-slate-500">
              <span className="font-mono font-semibold text-brand-700">{student.reg_number}</span>
              <span className="mx-2 text-slate-300">|</span>
              {student.class_admitted}
              <span className="mx-2 text-slate-300">|</span>
              {CURRENT_SESSION}
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
              student.status === 'Graduated'
                ? 'bg-brand-50 text-brand-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {student.status}
          </span>
        </div>

        <div className="print:hidden grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              ['fees', 'Fees', <Wallet key="w" className="h-4 w-4" />],
              ['results', 'Results', <FileText key="r" className="h-4 w-4" />],
              ['testimonials', 'Testimonials', <ScrollText key="t" className="h-4 w-4" />],
            ] as [Tab, string, JSX.Element][]
          ).map(([key, label, icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition-colors ${
                tab === key
                  ? 'bg-brand-700 text-white border-brand-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {error && <ErrorBox message={error} />}

        {loading ? (
          <Spinner label="Loading your records…" />
        ) : (
          <div className="print:hidden space-y-4">
            {tab === 'fees' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <StatCard label={`Total fees due (${CURRENT_SESSION})`} value={formatCurrency(due)} />
                  <StatCard label="Amount paid" value={formatCurrency(totalPaid)} tone="success" />
                  <StatCard label="Outstanding balance" value={formatCurrency(balance)} tone={balance > 0 ? 'danger' : 'success'} />
                </div>
                {balance > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex gap-3 text-amber-800">
                    <Info className="h-5 w-5 shrink-0 mt-0.5" />
                    <p className="text-sm leading-relaxed">
                      To clear your balance, pay into the school's designated bank account and bring
                      the teller to the Bursary for verification and receipt issuance.
                    </p>
                  </div>
                )}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                  <h2 className="font-bold text-slate-900 mb-4">Payment history</h2>
                  {payments.length === 0 ? (
                    <EmptyState icon={<Wallet className="h-8 w-8" />} title="No payments recorded yet" />
                  ) : (
                    <ul className="space-y-2.5">
                      {payments.map((p) => (
                        <li
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                        >
                          <div>
                            <p className="font-bold text-emerald-700">{formatCurrency(Number(p.amount_paid))}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {formatDate(p.payment_date)} · {p.academic_session}
                              {p.term ? ` · ${p.term}` : ''} · Receipt {p.receipt_number}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setPrintPayment(p);
                              doPrint('receipt');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors"
                          >
                            <Printer className="h-4 w-4" /> Print receipt
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {tab === 'results' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h2 className="font-bold text-slate-900 mb-4">Termly report cards</h2>
                {reports.length === 0 ? (
                  <EmptyState
                    icon={<FolderOpen className="h-8 w-8" />}
                    title="No report cards available"
                    hint="Results appear here once the school publishes them."
                  />
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {reports.map((rep) => (
                      <li key={rep.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-800">
                            {rep.academic_session}
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{rep.term}</span>
                        </div>
                        <p className="mt-2 font-bold text-slate-900">{rep.class_admitted}</p>
                        <p className="text-sm text-slate-500 mt-1">
                          Total <span className="font-semibold text-slate-800">{rep.total_score ?? '—'}</span> ·
                          Average <span className="font-semibold text-slate-800">{rep.average != null ? `${rep.average}%` : '—'}</span>
                          {rep.position != null && (
                            <>
                              {' '}· Position <span className="font-semibold text-slate-800">{rep.position}</span>
                            </>
                          )}
                        </p>
                        <button
                          onClick={() => {
                            setPrintReport(rep);
                            doPrint('report');
                          }}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors"
                        >
                          <Printer className="h-4 w-4" /> Print report card
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {tab === 'testimonials' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h2 className="font-bold text-slate-900 mb-4">Testimonials</h2>
                {testimonials.length === 0 ? (
                  <EmptyState
                    icon={<ScrollText className="h-8 w-8" />}
                    title="No testimonials issued"
                    hint="Testimonials issued by the school appear here."
                  />
                ) : (
                  <ul className="space-y-3">
                    {testimonials.map((t) => (
                      <li key={t.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-800">
                            {t.academic_session}
                          </span>
                          <button
                            onClick={() => {
                              setPrintTestimonial(t);
                              doPrint('testimonial');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors"
                          >
                            <Printer className="h-4 w-4" /> Print
                          </button>
                        </div>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">{t.content}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {printing === 'receipt' && printPayment && (
        <PrintableReceipt student={student} payment={printPayment} />
      )}
      {printing === 'report' && printReport && (
        <PrintableReport
          student={student}
          report={printReport}
          subjects={subjects[printReport.id] ?? []}
        />
      )}
      {printing === 'testimonial' && printTestimonial && (
        <PrintableTestimonial student={student} testimonial={printTestimonial} />
      )}
    </div>
  );
}

function PrintFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="print-sheet fixed inset-0 z-50 overflow-auto bg-white print:static print:bg-white">{children}</div>
  );
}

export function PrintableReceipt({ student, payment }: { student: Student; payment: FeePayment }) {
  return (
    <PrintFrame>
      <div className="max-w-2xl mx-auto p-10">
        <div className="text-center border-b-2 border-brand-800 pb-5">
          <p className="text-2xl font-black tracking-tight text-brand-900">DARUL KNOWLEDGE ACADEMY</p>
          <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">Official Fee Receipt</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <p><span className="text-slate-500">Receipt No:</span> <span className="font-bold">{payment.receipt_number}</span></p>
          <p className="text-right"><span className="text-slate-500">Date:</span> <span className="font-bold">{formatDate(payment.payment_date)}</span></p>
          <p><span className="text-slate-500">Student:</span> <span className="font-bold">{student.full_name}</span></p>
          <p className="text-right"><span className="text-slate-500">Reg No:</span> <span className="font-bold">{student.reg_number}</span></p>
          <p><span className="text-slate-500">Session:</span> <span className="font-bold">{payment.academic_session}</span></p>
          <p className="text-right"><span className="text-slate-500">Term:</span> <span className="font-bold">{payment.term ?? '—'}</span></p>
        </div>
        <div className="mt-6 rounded-xl border-2 border-emerald-200 bg-emerald-50 px-6 py-5 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Amount paid</p>
          <p className="text-3xl font-black text-emerald-800 mt-1">{formatCurrency(Number(payment.amount_paid))}</p>
        </div>
        {payment.notes && <p className="mt-4 text-sm text-slate-500">{payment.notes}</p>}
        <div className="mt-12 flex justify-end">
          <div className="text-center">
            <div className="h-10 w-40 border-b border-slate-400" />
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">Bursar's Signature</p>
          </div>
        </div>
        <p className="mt-10 text-center text-xs text-slate-400 uppercase tracking-widest">
          Verify this receipt at /verify using receipt number {payment.receipt_number}
        </p>
      </div>
    </PrintFrame>
  );
}

export function PrintableReport({
  student,
  report,
  subjects,
}: {
  student: Student;
  report: ReportCard;
  subjects: Pick<ReportCardSubject, 'subject_name' | 'score'>[];
}) {
  return (
    <PrintFrame>
      <div className="max-w-3xl mx-auto p-10">
        <div className="text-center border-b-2 border-brand-800 pb-5">
          <p className="text-2xl font-black tracking-tight text-brand-900">DARUL KNOWLEDGE ACADEMY</p>
          <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">
            Terminal Report Sheet · {report.term} · {report.academic_session}
          </p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <p><span className="text-slate-500">Student:</span> <span className="font-bold">{student.full_name}</span></p>
          <p className="text-right"><span className="text-slate-500">Reg No:</span> <span className="font-bold">{student.reg_number}</span></p>
          <p><span className="text-slate-500">Class:</span> <span className="font-bold">{report.class_admitted}</span></p>
          {report.position != null && (
            <p className="text-right"><span className="text-slate-500">Position:</span> <span className="font-bold">{report.position}</span></p>
          )}
        </div>
        <table className="mt-6 w-full text-sm border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="px-3 py-2 font-bold border-b border-slate-300">Subject</th>
              <th className="px-3 py-2 font-bold border-b border-slate-300 text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {subjects.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-slate-400" colSpan={2}>No subject scores recorded.</td>
              </tr>
            ) : (
              subjects.map((s, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="px-3 py-2">{s.subject_name}</td>
                  <td className="px-3 py-2 text-right font-semibold">{s.score ?? '—'}</td>
                </tr>
              ))
            )}
            <tr className="bg-slate-50 font-bold">
              <td className="px-3 py-2">Total</td>
              <td className="px-3 py-2 text-right">{report.total_score ?? '—'}</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="px-3 py-2">Average</td>
              <td className="px-3 py-2 text-right">{report.average != null ? `${report.average}%` : '—'}</td>
            </tr>
          </tbody>
        </table>
        {report.remarks && (
          <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
            <span className="font-bold text-slate-700">Principal's remarks: </span>
            <span className="text-slate-600">{report.remarks}</span>
          </div>
        )}
        <div className="mt-12 flex justify-end">
          <div className="text-center">
            <div className="h-10 w-40 border-b border-slate-400" />
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">Principal's Signature</p>
          </div>
        </div>
      </div>
    </PrintFrame>
  );
}

export function PrintableTestimonial({
  student,
  testimonial,
}: {
  student: Student;
  testimonial: { id: string; academic_session: string; content: string };
}) {
  return (
    <PrintFrame>
      <div className="max-w-3xl mx-auto p-10">
        <div className="text-center border-b-2 border-brand-800 pb-5">
          <p className="text-2xl font-black tracking-tight text-brand-900">DARUL KNOWLEDGE ACADEMY</p>
          <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">
            Student Testimonial · {testimonial.academic_session}
          </p>
        </div>
        <p className="mt-6 text-sm text-slate-600">This is to certify that</p>
        <p className="mt-1 text-xl font-black text-slate-900">{student.full_name}</p>
        <p className="text-sm text-slate-500">
          Reg. No. <span className="font-mono font-semibold">{student.reg_number}</span> ·{' '}
          {student.class_admitted}
        </p>
        <p className="mt-6 leading-relaxed text-slate-700">{testimonial.content}</p>
        <div className="mt-12 flex justify-end">
          <div className="text-center">
            <div className="h-10 w-40 border-b border-slate-400" />
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">Principal's Signature</p>
          </div>
        </div>
      </div>
    </PrintFrame>
  );
}
