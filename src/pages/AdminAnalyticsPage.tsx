import React from 'react';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Users, Stethoscope, CalendarClock, ArrowUpRight, BarChart2 } from 'lucide-react';

const ROLE_COLORS = ['#6366f1', '#8b5cf6', '#3b82f6'];
const STATUS_COLORS: Record<string, string> = {
  confirmed: '#10b981',
  pending: '#f59e0b',
  completed: '#6366f1',
  cancelled: '#f43f5e',
};

const card = 'relative overflow-hidden bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300';

const BentoCard = ({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay }} className={`${card} ${className}`}>
    {children}
  </motion.div>
);

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid rgba(148,163,184,0.3)',
  background: 'rgba(255,255,255,0.96)',
  fontSize: 12,
  color: '#0f172a',
};

const AdminAnalyticsPage = () => {
  const [loading, setLoading] = React.useState(true);
  const [users, setUsers] = React.useState<any[]>([]);
  const [doctors, setDoctors] = React.useState<any[]>([]);
  const [appointments, setAppointments] = React.useState<any[]>([]);
  const [patients, setPatients] = React.useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([
      api.get('/admin/users').then((r: any) => r.data).catch(() => []),
      api.get('/doctors').then((r: any) => r.data).catch(() => []),
      api.get('/appointments').then((r: any) => r.data).catch(() => []),
      api.get('/patients').then((r: any) => r.data).catch(() => []),
    ])
      .then(([u, d, a, p]) => {
        setUsers(Array.isArray(u) ? u : []);
        setDoctors(Array.isArray(d) ? d : []);
        setAppointments(Array.isArray(a) ? a : []);
        setPatients(Array.isArray(p) ? p : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const roleData = [
    { name: 'Patients', value: users.filter((u) => u.role === 'patient').length },
    { name: 'Doctors', value: users.filter((u) => u.role === 'doctor').length },
    { name: 'Admins', value: users.filter((u) => u.role === 'admin').length },
  ].filter((d) => d.value > 0);

  const statusOrder = ['confirmed', 'pending', 'completed', 'cancelled'];
  const statusData = statusOrder.map((s) => ({
    name: s.charAt(0).toUpperCase() + s.slice(1),
    key: s,
    count: appointments.filter((a) => (a.status || 'pending').toLowerCase() === s).length,
  }));

  const specCounts = new Map<string, number>();
  doctors.forEach((d) => {
    const key = d.specialty || d.specialization || 'General';
    specCounts.set(key, (specCounts.get(key) || 0) + 1);
  });
  const specData = Array.from(specCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const upcoming = appointments.filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && new Date(a.appointment_time).getTime() >= Date.now()).length;
  const completed = statusData.find((s) => s.key === 'completed')?.count || 0;
  const completionRate = appointments.length ? Math.round((completed / appointments.length) * 100) : 0;

  const kpis = [
    { label: 'Total users', value: users.length, icon: Users, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
    { label: 'Doctors', value: doctors.length, icon: Stethoscope, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
    { label: 'Patients', value: patients.length, icon: Users, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
    { label: 'Upcoming visits', value: upcoming, icon: CalendarClock, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  ];

  return (
    <PatientShell
      wide
      title="Analytics"
      subtitle="Live numbers for accounts, staff and appointments."
      actions={
        <div className="flex items-center gap-2 px-4 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
          <BarChart2 className="w-4 h-4 text-indigo-500" /> {completionRate}% visits completed
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
            <div className={`p-2.5 rounded-xl ${k.tone}`}><k.icon className="w-5 h-5" /></div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{k.label}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white truncate">{loading ? '—' : k.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <BentoCard className="lg:col-span-5 p-6" delay={0.05}>
          <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Accounts by role</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Share of each account type.</p>
          <div className="h-[280px] mt-2">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div>
            ) : roleData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">No user data.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={4} stroke="none" label={({ name, value }) => `${name}: ${value}`}>
                    {roleData.map((_, i) => <Cell key={i} fill={ROLE_COLORS[i % ROLE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </BentoCard>

        <BentoCard className="lg:col-span-7 p-6" delay={0.1}>
          <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Appointments by status</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Where current bookings stand.</p>
          <div className="h-[280px] mt-2">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
                  <Bar dataKey="count" name="Appointments" radius={[8, 8, 0, 0]} barSize={44}>
                    {statusData.map((s) => <Cell key={s.key} fill={STATUS_COLORS[s.key]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </BentoCard>

        <BentoCard className="lg:col-span-7 p-6" delay={0.15}>
          <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Doctors by specialty</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Staff coverage across departments.</p>
          <div className="h-[280px] mt-2">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">Loading chart…</div>
            ) : specData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">No staff data.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={specData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(139,92,246,0.06)' }} />
                  <Bar dataKey="count" name="Doctors" fill="#8b5cf6" radius={[0, 8, 8, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </BentoCard>

        <BentoCard className="lg:col-span-5 p-6 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-none" delay={0.2}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-indigo-100 text-xs font-semibold uppercase tracking-widest">Summary</div>
              <h3 className="text-2xl font-bold mt-2">{appointments.length} appointments</h3>
              <p className="text-indigo-100 mt-1 text-sm">Across {doctors.length} doctors and {patients.length} patients.</p>
            </div>
            <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
              <ArrowUpRight className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {statusData.map((s) => (
              <div key={s.key}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-indigo-100">{s.name}</span>
                  <span className="font-semibold">{s.count}</span>
                </div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full rounded-full bg-white" style={{ width: `${appointments.length ? Math.round((s.count / appointments.length) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>
    </PatientShell>
  );
};

export default AdminAnalyticsPage;
