import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users, Stethoscope, CalendarClock, BarChart2, ShieldCheck, ArrowRight, ChevronRight,
  UserPlus, Activity, CheckCircle2, Clock, XCircle, Star, MapPin,
} from 'lucide-react';

const card = 'relative overflow-hidden bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300';

const BentoCard = ({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay }} className={`${card} ${className}`}>
    {children}
  </motion.div>
);

const StatPill = ({ icon: Icon, label, value, tone }: { icon: any; label: string; value: string; tone: string }) => (
  <div className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
    <div className={`p-2.5 rounded-xl ${tone}`}>
      <Icon className="w-5 h-5" />
    </div>
    <div className="min-w-0">
      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{label}</div>
      <div className="text-lg font-bold text-slate-900 dark:text-white truncate">{value}</div>
    </div>
  </div>
);

const QUICK_ACTIONS = [
  { to: '/admin/users', label: 'Users', desc: 'Accounts and roles', icon: Users, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  { to: '/admin/doctors', label: 'Staff', desc: 'Doctors and clinics', icon: Stethoscope, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
  { to: '/admin/appointments', label: 'Appointments', desc: 'All bookings', icon: CalendarClock, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  { to: '/admin/analytics', label: 'Analytics', desc: 'Trends and charts', icon: BarChart2, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { to: '/admin/settings', label: 'Settings', desc: 'Platform options', icon: ShieldCheck, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
];

const roleTone: Record<string, string> = {
  admin: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  doctor: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  patient: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
};

const statusTone: Record<string, string> = {
  confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  completed: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

type Appt = { id: string; doctor_id?: string; patient_name?: string; appointment_time: string; reason?: string; type?: string; status?: string };
type Staff = { id: any; name?: string; full_name?: string; specialization?: string; specialty?: string; rating?: number; location?: string; avatar?: string; image?: string };

const AdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [stats, setStats] = React.useState<any>({});
  const [users, setUsers] = React.useState<any[]>([]);
  const [appointments, setAppointments] = React.useState<Appt[]>([]);
  const [doctors, setDoctors] = React.useState<Staff[]>([]);

  React.useEffect(() => {
    Promise.all([
      api.get('/admin/stats').then((r: any) => r.data).catch(() => ({})),
      api.get('/admin/users').then((r: any) => r.data).catch(() => []),
      api.get('/appointments').then((r: any) => r.data).catch(() => []),
      api.get('/doctors').then((r: any) => r.data).catch(() => []),
    ])
      .then(([s, u, a, d]) => {
        setStats(s || {});
        setUsers(Array.isArray(u) ? u : []);
        setAppointments(Array.isArray(a) ? a : []);
        setDoctors(Array.isArray(d) ? d : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const now = Date.now();
  const upcoming = appointments
    .filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && new Date(a.appointment_time).getTime() >= now)
    .sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
  const byStatus = {
    confirmed: appointments.filter((a) => a.status === 'confirmed').length,
    pending: appointments.filter((a) => a.status === 'pending').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
  };
  const totalAppts = appointments.length || 1;
  const recentUsers = [...users]
    .sort((a, b) => +new Date(b.created_at || 0) - +new Date(a.created_at || 0))
    .slice(0, 5);
  const topDoctors = [...doctors].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);
  const firstName = (user?.name || 'Admin').split(' ').slice(-1)[0];

  return (
    <PatientShell
      wide
      title="Admin dashboard"
      subtitle={`${greeting()}, ${firstName}. Here is the platform overview for today.`}
      actions={
        <Link to="/admin/users">
          <Button size="lg" className="rounded-full px-7 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 h-12 text-base">
            <UserPlus className="w-5 h-5 mr-2" /> Manage users
          </Button>
        </Link>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatPill icon={Users} label="Total users" value={`${loading ? '—' : stats.total_users ?? users.length}`} tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400" />
        <StatPill icon={Stethoscope} label="Doctors" value={`${loading ? '—' : stats.doctors ?? doctors.length}`} tone="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400" />
        <StatPill icon={Users} label="Patients" value={`${loading ? '—' : stats.patients ?? 0}`} tone="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" />
        <StatPill icon={CalendarClock} label="Appointments" value={`${loading ? '—' : stats.appointments ?? appointments.length}`} tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Hero */}
        <BentoCard className="lg:col-span-8 p-6 lg:p-7 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-none" delay={0.05}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-indigo-100 text-xs font-semibold uppercase tracking-widest">Platform overview</div>
              <h3 className="text-2xl font-bold mt-2">SmartCare is running smoothly</h3>
              <p className="text-indigo-100 mt-1 max-w-xl">
                {upcoming.length} upcoming {upcoming.length === 1 ? 'visit' : 'visits'}, {byStatus.pending} waiting for confirmation and {doctors.length} doctors on the roster.
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
              <Activity className="w-7 h-7" />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4" /> {byStatus.confirmed} confirmed
            </div>
            <div className="flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-sm font-medium">
              <Clock className="w-4 h-4" /> {byStatus.pending} pending
            </div>
            <div className="flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-sm font-medium">
              <Users className="w-4 h-4" /> {users.length} accounts
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/admin/appointments">
              <Button className="rounded-full bg-white text-indigo-700 hover:bg-indigo-50 font-semibold">
                <CalendarClock className="w-4 h-4 mr-2" /> View appointments
              </Button>
            </Link>
            <Link to="/admin/analytics">
              <Button variant="ghost" className="rounded-full text-white hover:bg-white/15 hover:text-white">
                Open analytics <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </BentoCard>

        {/* Quick actions */}
        <BentoCard className="lg:col-span-4 p-5" delay={0.1}>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Quick actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((a) => (
              <Link key={a.to} to={a.to} className="group flex flex-col gap-2 p-3 rounded-2xl border border-slate-200/70 dark:border-white/10 hover:border-indigo-400/60 dark:hover:border-indigo-400/40 hover:bg-indigo-50/40 dark:hover:bg-white/5 transition-colors">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${a.tone}`}>
                  <a.icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{a.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{a.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </BentoCard>

        {/* Upcoming appointments */}
        <BentoCard className="lg:col-span-8 p-0" delay={0.15}>
          <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
              <CalendarClock className="w-5 h-5 text-indigo-500" /> Upcoming appointments
            </h3>
            <Link to="/admin/appointments" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline inline-flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-4 space-y-3">
            {loading ? (
              <p className="text-sm text-slate-500 p-4">Loading appointments…</p>
            ) : upcoming.length > 0 ? (
              upcoming.slice(0, 4).map((appt, i) => {
                const date = new Date(appt.appointment_time);
                const status = (appt.status || 'pending').toLowerCase();
                return (
                  <div key={appt.id || i} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 hover:bg-indigo-50/50 dark:hover:bg-white/10 transition-colors">
                    <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{appt.reason || 'Consultation'}</div>
                      <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                        Dr. {String(appt.doctor_id || 'Unassigned').replace(/^Dr\.\s*/, '')} · {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <span className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${statusTone[status] || statusTone.pending}`}>{status}</span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10">
                <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No upcoming appointments.</p>
              </div>
            )}
          </div>
        </BentoCard>

        {/* Right column */}
        <div className="lg:col-span-4 space-y-6">
          <BentoCard className="p-6" delay={0.2}>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Appointments by status</h3>
            <div className="space-y-3">
              {([
                ['Confirmed', byStatus.confirmed, 'bg-emerald-500'],
                ['Pending', byStatus.pending, 'bg-amber-500'],
                ['Completed', byStatus.completed, 'bg-indigo-500'],
                ['Cancelled', byStatus.cancelled, 'bg-rose-500'],
              ] as const).map(([label, count, bar]) => (
                <div key={label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-slate-600 dark:text-slate-300">{label}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.round((count / totalAppts) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard className="p-6 bg-gradient-to-br from-violet-600 to-indigo-600 text-white border-none" delay={0.25}>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-white/20 rounded-xl"><Stethoscope className="w-5 h-5" /></div>
              <div>
                <h3 className="font-bold text-lg leading-tight">Top rated staff</h3>
                <p className="text-violet-100 text-xs">By patient rating</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {topDoctors.length > 0 ? topDoctors.slice(0, 3).map((d) => (
                <div key={d.id} className="flex items-center gap-3">
                  {d.avatar || d.image ? (
                    <img src={d.avatar || d.image} alt="" className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><Stethoscope className="w-4 h-4" /></div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{d.full_name || d.name || 'Doctor'}</div>
                    <div className="text-xs text-violet-100 truncate">{d.specialty || d.specialization || 'General'}</div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold shrink-0">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" /> {d.rating ?? '—'}
                  </div>
                </div>
              )) : (
                <p className="text-sm text-violet-100">No staff found.</p>
              )}
            </div>
            <Link to="/admin/doctors" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-white hover:underline">
              View all staff <ChevronRight className="w-4 h-4" />
            </Link>
          </BentoCard>
        </div>

        {/* Recent users */}
        <BentoCard className="lg:col-span-8 p-0" delay={0.3}>
          <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
            <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
              <Users className="w-5 h-5 text-blue-500" /> Newest accounts
            </h3>
            <Link to="/admin/users" className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1">
              All users <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-4 space-y-2">
            {recentUsers.length > 0 ? recentUsers.map((u) => (
              <Link key={u.id} to="/admin/users" className="flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                {u.avatar ? (
                  <img src={u.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 flex items-center justify-center text-sm font-bold">
                    {(u.full_name || u.name || u.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{u.full_name || u.name || 'User'}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</div>
                </div>
                <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${roleTone[u.role] || roleTone.patient}`}>{u.role}</span>
              </Link>
            )) : (
              <p className="text-sm text-slate-500 p-4">No users found.</p>
            )}
          </div>
        </BentoCard>

        {/* Staff preview */}
        <BentoCard className="lg:col-span-4 p-6" delay={0.35}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900 dark:text-white">Staff roster</h3>
            <Link to="/admin/doctors" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline inline-flex items-center gap-1">
              More <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {topDoctors.length > 0 ? topDoctors.map((d) => (
              <div key={d.id} className="flex items-center gap-3">
                {d.avatar || d.image ? (
                  <img src={d.avatar || d.image} alt="" className="w-9 h-9 rounded-full object-cover" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center"><Stethoscope className="w-4 h-4" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{d.full_name || d.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" /> {d.specialty || d.specialization} · {d.location || 'Clinic'}
                  </div>
                </div>
              </div>
            )) : (
              <p className="text-sm text-slate-500">No staff found.</p>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="secondary" className="rounded-full"><XCircle className="w-3 h-3 mr-1" /> {byStatus.cancelled} cancelled</Badge>
            <Badge variant="secondary" className="rounded-full"><BarChart2 className="w-3 h-3 mr-1" /> {doctors.length} doctors</Badge>
          </div>
        </BentoCard>
      </div>
    </PatientShell>
  );
};

export default AdminDashboard;
