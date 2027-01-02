import React, { useCallback, useEffect, useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';
import { getPatientDashboardData } from '@/lib/api';
import {
  Calendar, FileText, ArrowRight, Clock, Plus, Video, MessageSquare, Clipboard,
  BookOpen, Stethoscope, ChevronRight, Bell, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';

const QUICK_ACTIONS = [
  { to: '/book-appointment', label: 'Book visit', desc: 'Find a sample slot', icon: Calendar, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  { to: '/patient/medical-records', label: 'Visit summaries', desc: 'Signed notes', icon: FileText, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  { to: '/patient/lab-results', label: 'Lab results', desc: 'Example reports', icon: Clipboard, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { to: '/patient/messages', label: 'Messages', desc: 'Shared sample chat', icon: MessageSquare, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
  { to: '/patient/notifications', label: 'Notifications', desc: 'Sample updates', icon: Bell, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
  { to: '/resources', label: 'Education', desc: 'Health guides', icon: BookOpen, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const badgeTone: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20',
  in_progress: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/20',
};

export default function PatientDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await getPatientDashboardData();
      setData(d);
    } catch {
      setError('Could not load your dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const appointments = data?.upcoming_appointments ?? [];
  const records = data?.recent_records ?? [];
  const next = appointments[0];
  const firstName = (user?.full_name || user?.name || 'Demo Patient').split(' ')[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-black">
        <Sidebar />
        <div className="lg:pl-72 p-6 lg:p-10 space-y-6">
          <div className="h-10 w-64 rounded-xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-56 rounded-3xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
            <div className="lg:col-span-4 h-56 rounded-3xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-black text-foreground">
      <Sidebar />
      <div className="lg:pl-72 min-h-screen transition-all duration-300">
        <main className="px-4 sm:px-6 lg:px-10 pt-16 lg:pt-10 pb-10 max-w-[1600px] mx-auto space-y-6 lg:space-y-8">
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                {greeting()}, <span className="text-blue-600">{firstName}</span>
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-base lg:text-lg">Here is your sample patient overview.</p>
            </div>
            <Link to="/book-appointment">
              <Button size="lg" className="rounded-full px-7 bg-blue-600 hover:bg-blue-700 text-white h-12 text-base">
                <Plus className="w-5 h-5 mr-2" /> Book Appointment
              </Button>
            </Link>
          </header>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <p>This is a demo. All names, visits, records and messages are fictional and stay in this browser. No real vitals, diagnoses or medical care are shown or given.</p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
              <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className={`lg:col-span-8 p-6 lg:p-7 bg-gradient-to-br from-blue-600 to-teal-600 text-white ${card} border-none`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-blue-100 text-xs font-semibold uppercase tracking-widest">Next appointment</div>
                  {next ? (
                    <>
                      <h2 className="text-2xl font-bold mt-2">{next.doctor_name || 'Doctor'}</h2>
                      <p className="text-blue-100 mt-1">{next.reason || 'Consultation'}</p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold mt-2">No upcoming visits</h2>
                      <p className="text-blue-100 mt-1">Book a sample visit with a clinician when you are ready.</p>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-2xl bg-white/15 shrink-0"><Calendar className="w-7 h-7" /></div>
              </div>
              {next && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-sm font-medium">
                    <Clock className="w-4 h-4" />
                    {new Date(next.appointment_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {' · '}{new Date(next.appointment_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <Badge className="bg-white/20 text-white hover:bg-white/20 border-none">{(next.status || 'pending').replace('_', ' ')}</Badge>
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                {next && (
                  <Link to={`/video-call?appointment=${encodeURIComponent(next.id)}&mode=waiting`}>
                    <Button className="rounded-full bg-white text-blue-700 hover:bg-blue-50 font-semibold">
                      <Video className="w-4 h-4 mr-2" /> {next.status === 'in_progress' ? 'Rejoin consultation' : 'Open pre-call room'}
                    </Button>
                  </Link>
                )}
                <Link to="/patient/appointments">
                  <Button variant="ghost" className="rounded-full text-white hover:bg-white/15 hover:text-white">
                    View all appointments <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </section>

            <section className={`lg:col-span-4 p-5 ${card}`}>
              <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Quick actions</h2>
              <div className="grid grid-cols-2 gap-3">
                {QUICK_ACTIONS.map((a) => (
                  <Link key={a.to} to={a.to} className="group flex flex-col gap-2 p-3 rounded-2xl border border-slate-200/70 dark:border-white/10 hover:border-blue-400/60 hover:bg-blue-50/40 dark:hover:bg-white/5 transition-colors">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${a.tone}`}><a.icon className="w-4 h-4" /></div>
                    <div>
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{a.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{a.desc}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            <section className={`lg:col-span-8 p-0 ${card}`}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h2 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white"><Calendar className="w-5 h-5 text-blue-500" /> Upcoming appointments</h2>
                <Link to="/patient/appointments" className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1">View all <ChevronRight className="w-4 h-4" /></Link>
              </div>
              <div className="p-4 space-y-3">
                {appointments.length > 0 ? appointments.map((appt: any) => {
                  const date = new Date(appt.appointment_time);
                  return (
                    <div key={appt.id} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                      <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                        <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{appt.doctor_name || 'Doctor'}</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {appt.reason || 'Consultation'}
                        </div>
                      </div>
                      <Badge variant="outline" className={`rounded-full capitalize shrink-0 ${badgeTone[appt.status] || badgeTone.pending}`}>
                        {(appt.status || 'pending').replace('_', ' ')}
                      </Badge>
                    </div>
                  );
                }) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4"><Calendar className="w-8 h-8 text-slate-300" /></div>
                    <p className="text-slate-500 mb-3">No upcoming appointments</p>
                    <Link to="/book-appointment"><Button className="rounded-full bg-blue-600 hover:bg-blue-700"><Plus className="w-4 h-4 mr-2" /> Book a visit</Button></Link>
                  </div>
                )}
              </div>
            </section>

            <section className={`lg:col-span-4 p-6 space-y-3 ${card}`}>
              <h2 className="font-semibold text-slate-900 dark:text-white">Messages</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {data?.unread_messages ? `${data.unread_messages} unread sample message(s) from your clinician.` : 'No unread sample messages.'}
              </p>
              <Link to="/patient/messages" className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Open shared chat <ArrowRight className="w-4 h-4" />
              </Link>
            </section>

            <section className={`lg:col-span-12 p-0 ${card}`}>
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h2 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white"><FileText className="w-5 h-5 text-indigo-500" /> Recent visit summaries</h2>
                <Link to="/patient/medical-records" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline inline-flex items-center gap-1">All summaries <ChevronRight className="w-4 h-4" /></Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {records.length > 0 ? records.map((rec: any) => (
                  <Link key={rec.id} to="/patient/medical-records" className="bg-slate-50 dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5 hover:border-blue-400/50 transition-all">
                    <div className="flex items-start justify-between mb-3">
                      <div className="p-2 bg-indigo-100 dark:bg-indigo-900/25 text-indigo-600 dark:text-indigo-400 rounded-lg"><FileText className="w-4 h-4" /></div>
                      <span className="text-xs text-slate-400">{new Date(rec.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="font-medium text-slate-900 dark:text-white truncate">{rec.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">{rec.summary}</p>
                  </Link>
                )) : (
                  <div className="col-span-full flex flex-col items-center text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3"><Stethoscope className="w-6 h-6" /></div>
                    <p className="text-slate-500 text-sm mb-3">No signed visit summaries yet. They appear after the doctor signs a note.</p>
                    <Link to="/patient/appointments"><Button variant="outline" className="rounded-full">Go to appointments</Button></Link>
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
