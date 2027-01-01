import React from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import api, { getDoctors } from '@/lib/api';
import {
  Calendar, Users, MessageSquare, Clock, Video, ArrowRight, ChevronRight,
  FileText, Stethoscope, Clipboard, BookOpen, CheckCircle, AlertCircle, Star, MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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
  { to: '/doctor/appointments', label: 'Schedule', desc: 'All visits', icon: Calendar, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  { to: '/patients', label: 'Patients', desc: 'Patient list', icon: Users, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  { to: '/doctor/messages', label: 'Messages', desc: 'Patient chats', icon: MessageSquare, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
  { to: '/doctor/records', label: 'Records', desc: 'Visit notes', icon: FileText, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { to: '/waiting-room', label: 'Waiting room', desc: 'Test devices', icon: Video, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400' },
  { to: '/resources', label: 'Education', desc: 'Share guides', icon: BookOpen, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

type Appt = { id: string; doctor_id?: string; patient_name?: string; appointment_time: string; reason?: string; type?: string; status?: string };

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [appointments, setAppointments] = React.useState<Appt[]>([]);
  const [patients, setPatients] = React.useState<any[]>([]);
  const [records, setRecords] = React.useState<any[]>([]);
  const [me, setMe] = React.useState<any>(null);

  React.useEffect(() => {
    Promise.all([
      (api as any).get('/appointments').then((r: any) => r.data).catch(() => []),
      (api as any).get('/patients').then((r: any) => r.data).catch(() => []),
      (api as any).get('/medical-records').then((r: any) => r.data).catch(() => []),
      getDoctors().catch(() => []),
    ])
      .then(([appts, pats, recs, docs]) => {
        const patList = Array.isArray(pats) ? pats : [];
        const apptList = (Array.isArray(appts) ? appts : []).map((a: Appt, i: number) => ({
          ...a,
          patient_name: a.patient_name || (patList.length ? patList[i % patList.length]?.name : 'Patient') || 'Patient',
        }));
        setAppointments(apptList);
        setPatients(patList);
        setRecords(Array.isArray(recs) ? recs : []);
        const list = Array.isArray(docs) ? docs : [];
        const mine = list.find((d: any) => String(d.id) === String(user?.id) || d.email === user?.email);
        setMe(mine || list[0] || null);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const patientName = (appt: Appt) => appt.patient_name || 'Patient';

  const now = Date.now();
  const upcoming = appointments
    .filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && new Date(a.appointment_time).getTime() >= now)
    .sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
  const pending = appointments.filter((a) => a.status === 'pending');
  const today = upcoming.filter((a) => new Date(a.appointment_time).toDateString() === new Date().toDateString());
  const next = upcoming[0];
  const firstName = user?.name?.replace(/^Dr\.\s*/, '').split(' ')[0] || 'Doctor';

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-black text-foreground selection:bg-indigo-500/30">
      <Sidebar />
      <div className="lg:pl-72 min-h-screen transition-all duration-300">
        <main className="px-4 sm:px-6 lg:px-10 pt-16 lg:pt-10 pb-10 max-w-[1600px] mx-auto space-y-6 lg:space-y-8">
          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <motion.h1 initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                {greeting()},{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">Dr. {firstName}</span>
              </motion.h1>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-base lg:text-lg">
                Here is your clinic overview for today.
              </p>
            </div>
            <Link to="/doctor/appointments">
              <Button size="lg" className="rounded-full px-7 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 h-12 text-base">
                <Calendar className="w-5 h-5 mr-2" /> View schedule
              </Button>
            </Link>
          </header>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatPill icon={Clock} label="Today" value={`${today.length} visits`} tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15" />
            <StatPill icon={Calendar} label="Upcoming" value={`${upcoming.length} booked`} tone="bg-violet-50 text-violet-600 dark:bg-violet-500/15" />
            <StatPill icon={Users} label="Patients" value={`${patients.length} total`} tone="bg-blue-50 text-blue-600 dark:bg-blue-500/15" />
            <StatPill icon={AlertCircle} label="Pending" value={`${pending.length} to confirm`} tone="bg-amber-50 text-amber-600 dark:bg-amber-500/15" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Next appointment hero */}
            <BentoCard className="lg:col-span-8 p-6 lg:p-7 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-none" delay={0.05}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-indigo-100 text-xs font-semibold uppercase tracking-widest">Next visit</div>
                  {next ? (
                    <>
                      <h3 className="text-2xl font-bold mt-2">{patientName(next)}</h3>
                      <p className="text-indigo-100 mt-1">{next.reason || 'Consultation'}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-2xl font-bold mt-2">No upcoming visits</h3>
                      <p className="text-indigo-100 mt-1">Your schedule is clear for now.</p>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
                  <Stethoscope className="w-7 h-7" />
                </div>
              </div>

              {next && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-sm font-medium">
                    <Clock className="w-4 h-4" />
                    {new Date(next.appointment_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {' · '}
                    {new Date(next.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <Badge className="bg-white/20 text-white hover:bg-white/20 capitalize border-none">{next.status}</Badge>
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {next && (
                  <Link to={next.type === 'video' || next.type === 'telemedicine' ? '/waiting-room' : '/doctor/appointments'}>
                    <Button className="rounded-full bg-white text-indigo-700 hover:bg-indigo-50 font-semibold">
                      <Video className="w-4 h-4 mr-2" /> Start visit
                    </Button>
                  </Link>
                )}
                <Link to="/doctor/appointments">
                  <Button variant="ghost" className="rounded-full text-white hover:bg-white/15 hover:text-white">
                    View all appointments <ArrowRight className="w-4 h-4 ml-2" />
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

            {/* Upcoming schedule */}
            <BentoCard className="lg:col-span-8 p-0" delay={0.15}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
                  <Calendar className="w-5 h-5 text-indigo-500" /> Upcoming visits
                </h3>
                <Link to="/doctor/appointments" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline inline-flex items-center gap-1">
                  View all <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="p-4 space-y-3">
                {upcoming.length > 0 ? (
                  upcoming.map((appt, i) => {
                    const date = new Date(appt.appointment_time);
                    const isVideo = appt.type === 'video' || appt.type === 'telemedicine';
                    return (
                      <div key={appt.id || i} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 hover:bg-indigo-50/50 dark:hover:bg-white/10 transition-colors">
                        <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex flex-col items-center justify-center">
                          <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                          <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{patientName(appt)}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                            {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {appt.reason || 'Consultation'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isVideo && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400 font-medium">
                              <Video className="w-3.5 h-3.5" /> Video
                            </span>
                          )}
                          <Badge variant={appt.status === 'confirmed' ? 'default' : 'secondary'} className="capitalize">{appt.status}</Badge>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500">No upcoming visits on your schedule.</p>
                  </div>
                )}
              </div>
            </BentoCard>

            {/* Right column */}
            <div className="lg:col-span-4 space-y-6">
              <BentoCard className="p-6 bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-none" delay={0.2}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2.5 bg-white/20 rounded-xl"><Video className="w-5 h-5" /></div>
                  <div>
                    <h3 className="font-bold text-lg leading-tight">Telemedicine</h3>
                    <p className="text-emerald-100 text-xs">Start a video visit</p>
                  </div>
                </div>
                <p className="text-sm text-emerald-50 mb-4 opacity-90">Test your camera and mic first, then join the patient in a secure room.</p>
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/waiting-room">
                    <Button className="w-full rounded-full bg-white text-emerald-700 hover:bg-emerald-50 font-semibold text-sm">Waiting room</Button>
                  </Link>
                  <Link to="/patient/video-call">
                    <Button variant="ghost" className="w-full rounded-full text-white bg-white/15 hover:bg-white/25 hover:text-white text-sm">Join call</Button>
                  </Link>
                </div>
              </BentoCard>

              <BentoCard className="p-6" delay={0.25}>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Your practice</h3>
                {me ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      {me.avatar || me.image ? (
                        <img src={me.avatar || me.image} alt="" className="w-11 h-11 rounded-full object-cover" />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center"><Stethoscope className="w-5 h-5" /></div>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{me.full_name || me.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{me.specialty || me.specialization}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> {me.rating} · {me.reviewCount} reviews
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <MapPin className="w-4 h-4 text-indigo-500" /> {me.location}
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <Clipboard className="w-4 h-4 text-indigo-500" /> {me.experience} experience
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No practice details.</p>
                )}
              </BentoCard>
            </div>

            {/* Recent records */}
            <BentoCard className="lg:col-span-12 p-0" delay={0.3}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
                  <FileText className="w-5 h-5 text-blue-500" /> Recent medical records
                </h3>
                <Link to="/doctor/records" className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1">
                  All records <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {records.length > 0 ? (
                  records.slice(-3).reverse().map((rec: any, i: number) => (
                    <Link key={rec.id || i} to="/doctor/records" className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5 hover:border-indigo-400/50 transition-all group">
                      <div className="flex items-start justify-between mb-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/25 text-blue-600 dark:text-blue-400 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-400">
                          {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : '—'}
                        </span>
                      </div>
                      <h4 className="font-medium text-slate-900 dark:text-white truncate">{rec.visit_type || 'Visit record'}</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">Encrypted record. Open Medical Records to review.</p>
                    </Link>
                  ))
                ) : (
                  <div className="col-span-full flex flex-col items-center text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <p className="text-slate-500 text-sm">No recent records found.</p>
                  </div>
                )}
              </div>
            </BentoCard>
          </div>
        </main>
      </div>
    </div>
  );
}

const DashboardSkeleton = () => (
  <div className="min-h-screen bg-[#fafafa] dark:bg-black p-6 lg:p-10 lg:pl-80 space-y-8">
    <div className="flex justify-between">
      <div className="space-y-2">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-6 w-48" />
      </div>
      <Skeleton className="h-12 w-40 rounded-full" />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
    <div className="grid grid-cols-12 gap-6">
      <Skeleton className="col-span-12 lg:col-span-8 h-56 rounded-3xl" />
      <Skeleton className="col-span-12 lg:col-span-4 h-56 rounded-3xl" />
      <Skeleton className="col-span-12 lg:col-span-8 h-64 rounded-3xl" />
      <Skeleton className="col-span-12 lg:col-span-4 h-64 rounded-3xl" />
    </div>
  </div>
);
