import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Users, Stethoscope, CalendarClock, BarChart2, RefreshCw, Info, FileText } from 'lucide-react';

const ROLE_COLORS = ['#3b82f6', '#14b8a6', '#8b5cf6'];
const STATUS_COLORS: Record<string, string> = { pending: '#f59e0b', confirmed: '#10b981', in_progress: '#3b82f6', completed: '#6366f1', cancelled: '#f43f5e' };
const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';
const tooltipStyle = { borderRadius: 12, border: '1px solid rgba(148,163,184,0.3)', background: 'rgba(255,255,255,0.96)', fontSize: 12, color: '#0f172a' };

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/admin/analytics');
      setData(res.data || {});
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const statusData = useMemo(
    () => (data?.byStatus || []).map((s: any) => ({ ...s, name: String(s.status).replace('_', ' ').replace(/^\w/, (c: string) => c.toUpperCase()) })),
    [data],
  );
  const specData = useMemo(() => {
    const list = Array.isArray(data?.bySpecialty) ? data.bySpecialty : [];
    return specialtyFilter === 'all' ? list : list.filter((s: any) => s.name === specialtyFilter);
  }, [data, specialtyFilter]);
  const roleData = data ? [
    { name: 'Patients', value: data.patients },
    { name: 'Doctors', value: data.doctors },
    { name: 'Admins', value: Math.max(0, (data.users || 0) - (data.patients || 0) - (data.doctors || 0)) },
  ].filter((d) => d.value > 0) : [];
  const totalAppointments = data?.appointments || 0;
  const completionRate = totalAppointments ? Math.round((data?.completedVisits || 0) / totalAppointments * 100) : 0;

  return (
    <PatientShell
      wide
      title="Analytics"
      subtitle="Derived from the same shared demo data. Numbers change as you book, confirm, complete, sign notes and message."
      actions={<Button variant="outline" className="rounded-full" onClick={() => void load()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Sample analytics only. Data is local to this browser and fictional.</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total users', value: data?.users, icon: Users, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
          { label: 'Patients', value: data?.patients, icon: Users, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400' },
          { label: 'Doctors', value: data?.doctors, icon: Stethoscope, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
          { label: 'Appointments', value: totalAppointments, icon: CalendarClock, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
          { label: 'Signed summaries', value: data?.records?.signed, icon: FileText, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
        ].map((k) => (
          <div key={k.label} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
            <div className={`p-2.5 rounded-xl ${k.tone}`}><k.icon className="w-5 h-5" /></div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{k.label}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white">{loading ? '—' : (k.value ?? 0)}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className={`lg:col-span-5 p-6 ${card}`}>
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">Accounts by role</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Share of each sample account type.</p>
          <div className="h-[260px] mt-2">
            {loading ? <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div>
              : roleData.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-slate-500">No user data.</div>
                : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} stroke="none" label={({ name, value }) => `${name}: ${value}`}>
                        {roleData.map((_, i) => <Cell key={i} fill={ROLE_COLORS[i % ROLE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
          </div>
        </section>

        <section className={`lg:col-span-7 p-6 ${card}`}>
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">Appointments by status</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Live from the shared demo store.</p>
          <div className="h-[260px] mt-2">
            {loading ? <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(59,130,246,0.06)' }} />
                  <Bar dataKey="count" name="Appointments" radius={[8, 8, 0, 0]} barSize={40}>
                    {statusData.map((s: any) => <Cell key={s.status} fill={STATUS_COLORS[s.status]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className={`lg:col-span-7 p-6 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-lg text-slate-900 dark:text-white">Visits by specialty</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Count of sample appointments per care area.</p>
            </div>
            <select value={specialtyFilter} onChange={(e) => setSpecialtyFilter(e.target.value)} aria-label="Filter by specialty"
              className="h-9 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 px-3 text-sm">
              <option value="all">All specialties</option>
              {(data?.bySpecialty || []).map((s: any) => <option key={s.name} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <div className="h-[260px] mt-2">
            {loading ? <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div>
              : specData.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-slate-500">No data for this filter.</div>
                : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={specData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.2)" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(59,130,246,0.06)' }} />
                      <Bar dataKey="count" name="Visits" fill="#14b8a6" radius={[0, 8, 8, 0]} barSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
          </div>
        </section>

        <section className={`lg:col-span-5 p-6 bg-gradient-to-br from-blue-600 to-teal-600 text-white ${card} border-none`}>
          <div className="flex items-center gap-2 text-blue-100 text-xs font-semibold uppercase tracking-widest"><BarChart2 className="w-4 h-4" /> Summary</div>
          <h2 className="text-2xl font-bold mt-2">{totalAppointments} sample appointments</h2>
          <p className="text-blue-100 mt-1 text-sm">{completionRate}% completed · {data?.records?.signed ?? 0} signed summaries · {data?.records?.draft ?? 0} drafts</p>
          <div className="mt-6 space-y-3">
            {statusData.map((s: any) => (
              <div key={s.status}>
                <div className="flex items-center justify-between text-sm mb-1"><span className="text-blue-100">{s.name}</span><span className="font-semibold">{s.count}</span></div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden"><div className="h-full rounded-full bg-white" style={{ width: `${totalAppointments ? Math.round((s.count / totalAppointments) * 100) : 0}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-6 text-sm text-blue-100">
            Doctor review status: {(data?.verification || []).map((v: any) => `${v.count} ${v.status}`).join(' · ')}
          </div>
        </section>
      </div>
    </PatientShell>
  );
}
