import { Link } from 'react-router-dom';
import { GraduationCap, Wallet, FileText, ShieldCheck, Users, School } from 'lucide-react';
import { Logo } from '../components/ui';

const cards = [
  {
    to: '/student',
    icon: GraduationCap,
    title: 'Student Portal',
    desc: 'Check your fee balance, payment history and termly report cards. Print receipts and results.',
  },
  {
    to: '/admin',
    icon: Users,
    title: 'Staff & Admin Portal',
    desc: 'Manage students, record fee payments, publish results and issue testimonials.',
  },
  {
    to: '/verify',
    icon: ShieldCheck,
    title: 'Verify a Document',
    desc: 'Confirm that a receipt, report card or testimonial issued by the school is genuine.',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-brand-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-white/10 flex items-center justify-center">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="font-bold leading-tight">Darul Knowledge Academy</p>
              <p className="text-xs text-brand-200">Student Information Portal</p>
            </div>
          </div>
          <Link
            to="/verify"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-lg transition-colors"
          >
            <ShieldCheck className="h-4 w-4" /> Verify a document
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">Welcome</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-slate-900 leading-tight">
            One place for school fees, results and records
          </h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            Students and parents can track fees and print report cards. Staff manage enrolment,
            payments and publications. Employers and institutions can verify any document we issue.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {cards.map(({ to, icon: Icon, title, desc }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-brand-300 transition-all"
            >
              <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center group-hover:bg-brand-700 group-hover:text-white transition-colors">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{desc}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-brand-700 group-hover:translate-x-0.5 transition-transform">
                Continue →
              </span>
            </Link>
          ))}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <Logo className="h-6 w-6" />
            <span>Darul Knowledge Academy</span>
          </div>
          <div className="flex items-center gap-1.5">
            <School className="h-4 w-4" /> <Wallet className="h-4 w-4" />{' '}
            <FileText className="h-4 w-4" />
          </div>
        </div>
      </footer>
    </div>
  );
}
