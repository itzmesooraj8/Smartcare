import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { getPatientDashboardData, getDoctors } from '@/lib/api';
import {
  Calendar, FileText, ArrowRight, Activity, Heart, Thermometer,
  Droplets, Clock, Plus, Video, MessageSquare, Clipboard,
  BookOpen, ShieldCheck, Stethoscope, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const card = 'relative overflow-hidden bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300';

const BentoCard = ({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    className={`${card} ${className}`}
  >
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
  { to: '/book-appointment', label: 'Book visit', desc: 'Find a time', icon: Calendar, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  { to: '/patient/medical-records', label: 'Records', desc: 'Secure vault', icon: FileText, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  { to: '/patient/lab-results', label: 'Lab results', desc: 'Test reports', icon: Clipboard, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { to: '/messages', label: 'Messages', desc: 'Care team', icon: MessageSquare, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
  { to: '/resources', label: 'Education', desc: 'Health guides', icon: BookOpen, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
  { to: '/waiting-room', label: 'Waiting room', desc: 'Test devices', icon: Video, tone: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function doctorName(appt: any, doctors: any[]) {
  const docs = doctors || [];
  const byId = docs.find((d) => String(d.id) === String(appt.doctor_id));
  if (byId) return byId.full_name || byId.name;
  const raw = String(appt.doctor_id || 'Doctor');
  const byName = docs.find((d) => String(d.full_name || d.name || '').toLowerCase().replace(/^dr\.\s*/, '') === raw.toLowerCase().replace(/^dr\.\s*/, ''));
  if (byName) return byName.full_name || byName.name;
  return raw.startsWith('Dr.') ? raw : `Dr. ${raw}`;
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<any>(null);
  const [doctors, setDoctors] = React.useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([
      getPatientDashboardData().catch((err) => { console.error(err); return null; }),
      getDoctors().catch(() => []),
    ])
      .then(([d, docs]) => {
        setData(d);
        setDoctors(Array.isArray(docs) ? docs : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const appointments = data?.upcoming_appointments ?? [];
  const records = data?.recent_records ?? [];
  const next = appointments[0];
  const firstName = user?.name?.split(' ')[0] || 'Patient';

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-black text-foreground selection:bg-indigo-500/30">
      <Sidebar />
      <div className="lg:pl-72 min-h-screen transition-all duration-300">
        <main className="px-4 sm:px-6 lg:px-10 pt-16 lg:pt-10 pb-10 max-w-[1600px] mx-auto space-y-6 lg:space-y-8">

          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <motion.h1
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {greeting()},{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">{firstName}</span>
              </motion.h1>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-base lg:text-lg">
                Here is your health overview for today.
              </p>
            </div>
            <Link to="/book-appointment">
              <Button size="lg" className="rounded-full px-7 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 h-12 text-base">
                <Plus className="w-5 h-5 mr-2" /> Book Appointment
              </Button>
            </Link>
          </header>

          {/* Vitals */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatPill icon={Heart} label="Heart rate" value="72 bpm" tone="bg-rose-50 text-rose-500 dark:bg-rose-500/15" />
            <StatPill icon={Droplets} label="Blood pressure" value="120/80" tone="bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15" />
            <StatPill icon={Thermometer} label="Temperature" value="98.6°F" tone="bg-orange-50 text-orange-500 dark:bg-orange-500/15" />
            <StatPill icon={Activity} label="Status" value="Healthy" tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Next appointment hero */}
            <BentoCard className="lg:col-span-8 p-6 lg:p-7 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-none" delay={0.05}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-indigo-100 text-xs font-semibold uppercase tracking-widest">Next appointment</div>
                  {next ? (
                    <>
                      <h3 className="text-2xl font-bold mt-2">{doctorName(next, doctors)}</h3>
                      <p className="text-indigo-100 mt-1">{next.reason || 'Consultation'}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-2xl font-bold mt-2">No upcoming visits</h3>
                      <p className="text-indigo-100 mt-1">Book a visit with a doctor when you are ready.</p>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
                  <Calendar className="w-7 h-7" />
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
                {next?.type === 'video' && (
                  <Link to="/patient/video-call">
                    <Button className="rounded-full bg-white text-indigo-700 hover:bg-indigo-50 font-semibold">
                      <Video className="w-4 h-4 mr-2" /> Join video call
                    </Button>
                  </Link>
                )}
                <Link to="/patient/appointments">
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
                  <Link
                    key={a.to}
                    to={a.to}
                    className="group flex flex-col gap-2 p-3 rounded-2xl border border-slate-200/70 dark:border-white/10 hover:border-indigo-400/60 dark:hover:border-indigo-400/40 hover:bg-indigo-50/40 dark:hover:bg-white/5 transition-colors"
                  >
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

            {/* Upcoming appointments list */}
            <BentoCard className="lg:col-span-8 p-0" delay={0.15}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
                  <Calendar className="w-5 h-5 text-indigo-500" /> Upcoming appointments
                </h3>
                <Link to="/patient/appointments" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline inline-flex items-center gap-1">
                  View all <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="p-4 space-y-3">
                {appointments.length > 0 ? (
                  appointments.map((appt: any, i: number) => {
                    const date = new Date(appt.appointment_time);
                    return (
                      <div key={appt.id || i} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 hover:bg-indigo-50/50 dark:hover:bg-white/10 transition-colors">
                        <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex flex-col items-center justify-center">
                          <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                          <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{doctorName(appt, doctors)}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                            {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {appt.reason || 'Consultation'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {appt.type === 'video' && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400 font-medium">
                              <Video className="w-3.5 h-3.5" /> Video
                            </span>
                          )}
                          <Badge variant={appt.status === 'confirmed' ? 'default' : 'secondary'} className="capitalize">
                            {appt.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500 mb-3">No upcoming appointments</p>
                    <Link to="/book-appointment">
                      <Button className="rounded-full bg-indigo-600 hover:bg-indigo-700">
                        <Plus className="w-4 h-4 mr-2" /> Book a visit
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </BentoCard>

            {/* Right column: telemedicine + security */}
            <div className="lg:col-span-4 space-y-6">
              <BentoCard className="p-6 bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-none" delay={0.2}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2.5 bg-white/20 rounded-xl"><Video className="w-5 h-5" /></div>
                  <div>
                    <h3 className="font-bold text-lg leading-tight">Telemedicine</h3>
                    <p className="text-emerald-100 text-xs">Video visits, anywhere</p>
                  </div>
                </div>
                <p className="text-sm text-emerald-50 mb-4 opacity-90">Test your camera and mic first, then join a secure video consultation.</p>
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
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Your records are private</h3>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  Medical records are encrypted on your device before they are saved.
                </p>
                <Link to="/patient/medical-records" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                  Open secure vault <ArrowRight className="w-4 h-4" />
                </Link>
              </BentoCard>
            </div>

            {/* Recent records */}
            <BentoCard className="lg:col-span-12 p-0" delay={0.3}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
                  <FileText className="w-5 h-5 text-blue-500" /> Recent medical records
                </h3>
                <Link to="/patient/medical-records" className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1">
                  Secure vault <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {records.length > 0 ? (
                  records.map((rec: any, i: number) => (
                    <Link key={i} to="/patient/medical-records" className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5 hover:border-indigo-400/50 transition-all group">
                      <div className="flex items-start justify-between mb-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/25 text-blue-600 dark:text-blue-400 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-slate-400">{new Date(rec.created_at).toLocaleDateString()}</span>
                      </div>
                      <h4 className="font-medium text-slate-900 dark:text-white truncate">{rec.title}</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">{rec.summary}</p>
                    </Link>
                  ))
                ) : (
                  <div className="col-span-full flex flex-col items-center text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <p className="text-slate-500 text-sm mb-3">No recent records found.</p>
                    <Link to="/patient/medical-records">
                      <Button variant="outline" className="rounded-full">Open secure vault</Button>
                    </Link>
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
