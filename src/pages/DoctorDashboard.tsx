import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import { useAuth } from '@/contexts/AuthContext';
import api, { getDoctors } from '@/lib/api';
import {
  Calendar, Users, MessageSquare, Clock, Video, ArrowRight, ChevronRight,
  FileText, Stethoscope, AlertCircle, CheckCircle, Star, MapPin, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';

const QUICK_ACTIONS = [
  { to: '/doctor/appointments', label: 'My schedule', desc: 'Confirm & start visits', icon: Calendar, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  { to: '/patients', label: 'Patients', desc: 'Your sample patients', icon: Users, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  { to: '/doctor/messages', label: 'Messages', desc: 'Shared sample chat', icon: MessageSquare, tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
  { to: '/doctor/records', label: 'Visit notes', desc: 'Write & sign summaries', icon: FileText, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  { to: '/doctor/notifications', label: 'Notifications', desc: 'Requests & messages', icon: AlertCircle, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
  { to: '/doctor/profile', label: 'Profile', desc: 'Edit availability', icon: Stethoscope, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

type Appt = { id: string; patient_id?: string; patient_name?: string; appointment_time: string; reason?: string; type?: string; status?: string };
const badgeTone: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20',
  in_progress: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/20',
};

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [apptRes, recRes, docs] = await Promise.all([
        api.get('/appointments').then((r: any) => r.data).catch(() => []),
        api.get('/medical-records').then((r: any) => r.data).catch(() => []),
        getDoctors().catch(() => []),
      ]);
      setAppointments(Array.isArray(apptRes) ? apptRes : []);
      setRecords(Array.isArray(recRes) ? recRes : []);
      const list = Array.isArray(docs) ? docs : [];
      setMe(list.find((d: any) => String(d.id) === String(user?.id) || d.email === user?.email) || null);
    } catch {
      setError('Could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const now = Date.now();
  const upcoming = appointments
    .filter((a) => !['cancelled', 'completed'].includes(a.status || '') && new Date(a.appointment_time).getTime() >= now)
    .sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
  const pending = appointments.filter((a) => a.status === 'pending');
  const today = upcoming.filter((a) => new Date(a.appointment_time).toDateString() === new Date().toDateString());
  const next = upcoming[0];
  const patientCount = new Set(appointments.map((a) => a.patient_id)).size;
  const firstName = (user?.name || user?.full_name || 'Doctor').replace(/^Dr\.\s*/, '').split(' ')[0];
  const drafts = records.filter((r) => r.status === 'draft').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-black">
        <Sidebar />
        <div className="lg:pl-72 p-6 lg:p-10 space-y-6">
          <div className="h-10 w-64 rounded-xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
          <div className="h-56 rounded-3xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />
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
                {greeting()}, <span className="text-blue-600">Dr. {firstName}</span>
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-base lg:text-lg">Your sample clinic overview. Only your visits are shown.</p>
            </div>
            <Link to="/doctor/appointments">
              <Button size="lg" className="rounded-full px-7 bg-blue-600 hover:bg-blue-700 text-white h-12 text-base">
                <Calendar className="w-5 h-5 mr-2" /> View schedule
              </Button>
            </Link>
          </header>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <p>Demo clinic. All patients, visits and notes are fictional. Flow: confirm → start consultation → complete → write and sign a sample summary.</p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
              <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Today', value: `${today.length} visits`, icon: Clock, tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15' },
              { label: 'Upcoming', value: `${upcoming.length} booked`, icon: Calendar, tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15' },
              { label: 'Requests to confirm', value: `${pending.length}`, icon: AlertCircle, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15' },
              { label: 'Patients', value: `${patientCount}`, icon: Users, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
                <div className={`p-2.5 rounded-xl ${s.tone}`}><s.icon className="w-5 h-5" /></div>
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{s.label}</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white truncate">{s.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className={`lg:col-span-8 p-6 lg:p-7 bg-gradient-to-br from-blue-600 to-teal-600 text-white ${card} border-none`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-blue-100 text-xs font-semibold uppercase tracking-widest">Next visit</div>
                  {next ? (
                    <>
                      <h2 className="text-2xl font-bold mt-2">{next.patient_name || 'Demo Patient'}</h2>
                      <p className="text-blue-100 mt-1">{next.reason || 'Consultation'}</p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold mt-2">No upcoming visits</h2>
                      <p className="text-blue-100 mt-1">New patient requests will show up here.</p>
                    </>
                  )}
                </div>
                <div className="p-3 rounded-2xl bg-white/15 shrink-0"><Stethoscope className="w-7 h-7" /></div>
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
                  <Link to="/doctor/appointments">
                    <Button className="rounded-full bg-white text-blue-700 hover:bg-blue-50 font-semibold"><Video className="w-4 h-4 mr-2" /> Manage this visit</Button>
                  </Link>
                )}
                <Link to="/doctor/appointments">
                  <Button variant="ghost" className="rounded-full text-white hover:bg-white/15 hover:text-white">All visits <ArrowRight className="w-4 h-4 ml-2" /></Button>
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
                <h2 className="font-semibold text-lg flex items-center gap-2 text-slate-900 dark:text-white"><Calendar className="w-5 h-5 text-blue-500" /> Upcoming visits</h2>
                <Link to="/doctor/appointments" className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1">View all <ChevronRight className="w-4 h-4" /></Link>
              </div>
              <div className="p-4 space-y-3">
                {upcoming.length > 0 ? upcoming.map((appt) => {
                  const date = new Date(appt.appointment_time);
                  return (
                    <div key={appt.id} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                      <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                        <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{appt.patient_name || 'Demo Patient'}</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {appt.reason || 'Consultation'}
                        </div>
                      </div>
                      <Badge variant="outline" className={`rounded-full capitalize shrink-0 ${badgeTone[appt.status || 'pending'] || badgeTone.pending}`}>
                        {(appt.status || 'pending').replace('_', ' ')}
                      </Badge>
                    </div>
                  );
                }) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4"><Calendar className="w-8 h-8 text-slate-300" /></div>
                    <p className="text-slate-500">No upcoming visits on your schedule.</p>
                  </div>
                )}
              </div>
            </section>

            <div className="lg:col-span-4 space-y-6">
              <section className={`p-6 ${card}`}>
                <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Your sample practice</h2>
                {me ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3">
                      {me.avatar || me.image ? <img src={me.avatar || me.image} alt="" className="w-11 h-11 rounded-full object-cover" /> : <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"><Stethoscope className="w-5 h-5" /></div>}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{me.full_name || me.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{me.specialty || me.specialization}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><Star className="w-4 h-4 text-amber-400 fill-amber-400" /> {me.rating} · {me.reviewCount} sample reviews</div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><MapPin className="w-4 h-4 text-blue-500" /> {me.location}</div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><CheckCircle className="w-4 h-4 text-blue-500" /> Review status: {me.verification || 'pending'} (sample)</div>
                    <Link to="/doctor/profile" className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium hover:underline">Edit profile & availability <ArrowRight className="w-4 h-4" /></Link>
                  </div>
                ) : <p className="text-sm text-slate-500">No practice details.</p>}
              </section>

              <section className={`p-6 ${card}`}>
                <h2 className="font-semibold text-slate-900 dark:text-white">Visit notes</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {drafts > 0 ? `${drafts} draft note(s) not signed yet.` : 'No unsigned draft notes.'}
                </p>
                <Link to="/doctor/records" className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                  Open visit notes <ArrowRight className="w-4 h-4" />
                </Link>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
