import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Users, Stethoscope, CalendarClock, BarChart2, RefreshCw, ArrowRight, FileText, MessageSquare, Info,
} from 'lucide-react';

const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/admin/stats');
      setStats(res.data || {});
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load demo statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const tiles = [
    { label: 'Users', value: stats?.total_users, icon: Users, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
    { label: 'Sample doctors', value: stats?.doctors, icon: Stethoscope, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
    { label: 'Appointments', value: stats?.appointments, icon: CalendarClock, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
    { label: 'Signed summaries', value: stats?.signed_records, icon: FileText, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
  ];

  return (
    <PatientShell
      wide
      title="Admin overview"
      subtitle="Numbers come from the same shared demo data as the patient and doctor views."
      actions={<Button variant="outline" className="rounded-full" onClick={() => void load()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Demo admin only. Everything is fictional sample data saved in this browser. Use Settings → Reset demo data to start again.</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
            <div className={`p-2.5 rounded-xl ${t.tone}`}><t.icon className="w-5 h-5" /></div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{t.label}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">{loading ? '—' : (t.value ?? 0)}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className={`lg:col-span-7 p-6 ${card}`}>
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">Appointments by status</h2>
          <dl className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
            {[['Requested', 'pending'], ['Confirmed', 'confirmed'], ['In consultation', 'in_progress'], ['Completed', 'completed'], ['Cancelled', 'cancelled']].map(([label, key]) => (
              <div key={key} className="rounded-2xl bg-slate-50 dark:bg-white/5 p-3">
                <dt className="text-[11px] uppercase tracking-wider text-slate-500">{label}</dt>
                <dd className="text-xl font-bold text-slate-900 dark:text-white mt-1">{loading ? '—' : (stats?.[key] ?? 0)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><MessageSquare className="w-4 h-4" /> {stats?.messages ?? 0} chat messages</span>
            <span>·</span>
            <span>{stats?.draft_records ?? 0} draft notes</span>
          </div>
        </section>

        <section className={`lg:col-span-5 p-6 ${card}`}>
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">Admin tools</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              { to: '/admin/doctors', label: 'Staff review and verification', icon: Stethoscope },
              { to: '/admin/users', label: 'User management', icon: Users },
              { to: '/admin/appointments', label: 'Appointments and status history', icon: CalendarClock },
              { to: '/admin/analytics', label: 'Analytics from shared demo data', icon: BarChart2 },
              { to: '/admin/settings', label: 'Settings, auto-confirm and reset', icon: RefreshCw },
            ].map((i) => (
              <li key={i.to}>
                <Link to={i.to} className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200/70 dark:border-white/10 hover:border-blue-400/60 transition-colors">
                  <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200"><i.icon className="w-4 h-4 text-blue-500" /> {i.label}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PatientShell>
  );
}
