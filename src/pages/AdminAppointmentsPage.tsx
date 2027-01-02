import React from 'react';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Search, CalendarClock, Video, Check, X, RotateCcw, CheckCircle2, Clock, Ban, ArrowUpRight,
} from 'lucide-react';

type Appt = { id: string; doctor_id?: string; doctor_name?: string; patient_name?: string; appointment_time: string; reason?: string; type?: string; status?: string; history?: Array<{ status: string; at: string; by?: string; note?: string; reason?: string }> };

const statusTone: Record<string, string> = {
  confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  in_progress: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
  cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  completed: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
};

const TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'today', label: 'Today' },
  { id: 'pending', label: 'Pending' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

const AdminAppointmentsPage = () => {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [appointments, setAppointments] = React.useState<Appt[]>([]);
  const [query, setQuery] = React.useState('');
  const [tab, setTab] = React.useState('all');
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const a = await api.get('/appointments').then((r: any) => r.data).catch(() => []);
      setAppointments(Array.isArray(a) ? a : []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const now = Date.now();
  const isPast = (a: Appt) => new Date(a.appointment_time).getTime() < now;
  const isToday = (a: Appt) => new Date(a.appointment_time).toDateString() === new Date().toDateString();
  const active = (a: Appt) => a.status !== 'cancelled' && a.status !== 'completed';

  const counts = {
    all: appointments.length,
    upcoming: appointments.filter((a) => active(a) && !isPast(a)).length,
    today: appointments.filter((a) => active(a) && isToday(a)).length,
    pending: appointments.filter((a) => a.status === 'pending').length,
    past: appointments.filter((a) => isPast(a) || a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
  };

  const inTab = (a: Appt) => {
    if (tab === 'all') return true;
    if (tab === 'upcoming') return active(a) && !isPast(a);
    if (tab === 'today') return active(a) && isToday(a);
    if (tab === 'pending') return a.status === 'pending';
    if (tab === 'past') return isPast(a) || a.status === 'completed';
    if (tab === 'cancelled') return a.status === 'cancelled';
    return true;
  };

  const q = query.trim().toLowerCase();
  const visible = appointments
    .filter(inTab)
    .filter((a) => !q
      || (a.reason || '').toLowerCase().includes(q)
      || (a.patient_name || '').toLowerCase().includes(q)
      || (a.doctor_name || '').toLowerCase().includes(q)
      || String(a.doctor_id || '').toLowerCase().includes(q))
    .sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));

  const setStatus = async (a: Appt, status: string, label: string) => {
    setBusyId(a.id);
    try {
      const res: any = await api.patch(`/appointments/${a.id}`, { status });
      const updated = res.data;
      setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, ...updated } : x)));
      toast({ title: `Appointment ${label}`, description: `${a.reason || 'Visit'} for ${a.patient_name}.` });
    } catch (e: any) {
      toast({ title: 'Could not update appointment', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const firstName = (a: Appt) => a.patient_name || 'Patient';

  return (
    <PatientShell
      wide
      title="Appointments"
      subtitle="See every booking and confirm or cancel visits."
      actions={
        <div className="flex items-center gap-2 px-4 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
          <CalendarClock className="w-4 h-4 text-indigo-500" /> {counts.upcoming} upcoming
        </div>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {([
          ['Upcoming', counts.upcoming, Clock, 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'],
          ['Today', counts.today, CalendarClock, 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400'],
          ['Pending', counts.pending, ArrowUpRight, 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'],
          ['Cancelled', counts.cancelled, Ban, 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'],
        ] as const).map(([label, value, Icon, tone]) => (
          <div key={label} className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
            <div className={`p-2.5 rounded-xl ${tone}`}><Icon className="w-5 h-5" /></div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider truncate">{label}</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white truncate">{loading ? '—' : value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by patient, doctor or reason"
                className="pl-10 h-11 rounded-xl"
                aria-label="Search appointments"
              />
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400 shrink-0">{visible.length} shown</div>
          </div>
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  tab === t.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-zinc-900 border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400/60'
                }`}
              >
                {t.label}
                <span className={`text-[11px] px-1.5 rounded-full ${tab === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400'}`}>
                  {counts[t.id as keyof typeof counts]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading appointments…</div>
          ) : visible.length === 0 ? (
            <div className="p-10 text-center">
              <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No appointments match your filters.</p>
            </div>
          ) : (
            visible.map((a, i) => {
              const date = new Date(a.appointment_time);
              const status = (a.status || 'pending').toLowerCase();
              const busy = busyId === a.id;
              const isVideo = a.type === 'video' || a.type === 'telemedicine';
              const doctor = a.doctor_name || String(a.doctor_id || 'Unassigned').replace(/^Dr\.\s*/, '');
              return (
                <motion.div
                  key={a.id || i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.3) }}
                  className="flex flex-col lg:flex-row lg:items-center gap-4 p-4 sm:p-5 hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="flex-shrink-0 w-12 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-semibold uppercase">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      <span className="text-lg font-bold leading-none">{date.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{a.reason || 'Consultation'}</div>
                      <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                        {firstName(a)} · {doctor} · {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${statusTone[status] || statusTone.pending}`}>{status}</span>
                        <span className="text-xs text-slate-400">{date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        {isVideo && (
                          <span className="inline-flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400 font-medium">
                            <Video className="w-3.5 h-3.5" /> Video
                          </span>
                        )}
                      </div>
                      {Array.isArray(a.history) && a.history.length > 0 && (
                        <details className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <summary className="cursor-pointer hover:text-blue-600">Status history ({a.history.length})</summary>
                          <ol className="mt-1 space-y-0.5 border-l border-slate-200 dark:border-white/10 pl-2">
                            {a.history.map((h, hi) => (
                              <li key={hi}>{h.status.replace('_', ' ')} · {new Date(h.at).toLocaleString()}{h.by ? ` · ${h.by}` : ''}{h.note ? ` · ${h.note}` : ''}{h.reason ? ` · ${h.reason}` : ''}</li>
                            ))}
                          </ol>
                        </details>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0">
                    {status === 'pending' && (
                      <Button size="sm" disabled={busy} onClick={() => setStatus(a, 'confirmed', 'confirmed')} className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white h-9 px-4">
                        <Check className="w-4 h-4 mr-1.5" /> Confirm
                      </Button>
                    )}
                    {status === 'in_progress' && (
                      <Button size="sm" disabled={busy} onClick={() => setStatus(a, 'completed', 'completed')} className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4">
                        <CheckCircle2 className="w-4 h-4 mr-1.5" /> Complete
                      </Button>
                    )}
                    {status === 'confirmed' && new Date(a.appointment_time).getTime() <= Date.now() && (
                      <Button size="sm" disabled={busy} onClick={() => setStatus(a, 'completed', 'completed')} className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4">
                          <CheckCircle2 className="w-4 h-4 mr-1.5" /> Complete
                      </Button>
                    )}
                    {status === 'confirmed' && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(a, 'cancelled', 'cancelled')} className="rounded-full h-9 px-4 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/20 dark:hover:bg-rose-500/10">
                        <X className="w-4 h-4 mr-1.5" /> Cancel
                      </Button>
                    )}
                    {status === 'cancelled' && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(a, 'confirmed', 'restored')} className="rounded-full h-9 px-4">
                        <RotateCcw className="w-4 h-4 mr-1.5" /> Restore
                      </Button>
                    )}
                    {status === 'completed' && (
                      <span className="text-xs text-slate-400 px-2">Closed</span>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </PatientShell>
  );
};

export default AdminAppointmentsPage;
