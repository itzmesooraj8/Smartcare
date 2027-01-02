import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import {
  Calendar, Clock, MapPin, Search, Filter, Video, CheckCircle, XCircle,
  AlertCircle, MessageSquare, RefreshCw, User, FileText, CircleDot,
} from 'lucide-react';

type Appt = {
  id: string;
  doctor_id?: string;
  patient_id?: string;
  patient_name?: string;
  appointment_time: string;
  reason?: string;
  type?: string;
  status?: string;
  history?: Array<{ status: string; at: string; by?: string; note?: string; reason?: string }>;
};

const statusMeta: Record<string, { label: string; cls: string; icon: any }> = {
  pending: { label: 'Requested', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20', icon: AlertCircle },
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20', icon: CheckCircle },
  in_progress: { label: 'In consultation', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/20', icon: CircleDot },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10', icon: CheckCircle },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/20', icon: XCircle },
};

export default function DoctorAppointmentsPage() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tab, setTab] = useState('upcoming');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/appointments');
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load your schedule.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const isUpcoming = (a: Appt) => new Date(a.appointment_time).getTime() >= Date.now() && !['cancelled', 'completed'].includes(a.status || '');
  const isToday = (a: Appt) => new Date(a.appointment_time).toDateString() === new Date().toDateString();
  const isPast = (a: Appt) => a.status === 'completed' || (new Date(a.appointment_time).getTime() < Date.now() && a.status !== 'cancelled' && a.status !== 'cancelled');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchesSearch = !q
        || String(a.patient_name || '').toLowerCase().includes(q)
        || String(a.reason || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [appointments, search, statusFilter]);

  const byTab = (t: string) => {
    if (t === 'upcoming') return filtered.filter(isUpcoming).sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
    if (t === 'today') return filtered.filter((a) => isToday(a) && a.status !== 'cancelled').sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
    if (t === 'past') return filtered.filter((a) => a.status === 'completed' || (isPast(a) && a.status !== 'cancelled')).sort((a, b) => +new Date(b.appointment_time) - +new Date(a.appointment_time));
    return filtered.filter((a) => a.status === 'cancelled');
  };

  const setStatus = async (appt: Appt, status: string, label: string) => {
    if (busyId) return;
    setBusyId(appt.id);
    try {
      await api.patch(`/appointments/${appt.id}`, { status });
      toast({ title: `Visit ${label}`, description: `${appt.patient_name || 'Patient'} · ${new Date(appt.appointment_time).toLocaleString()}` });
      await load();
    } catch (e: any) {
      toast({ title: 'Could not update this visit', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusyId(null);
    }
  };

  const upcoming = byTab('upcoming');
  const today = byTab('today');

  const AppointmentCard = ({ appointment }: { appointment: Appt }) => {
    const date = new Date(appointment.appointment_time);
    const status = appointment.status || 'pending';
    const meta = statusMeta[status] || statusMeta.pending;
    const StatusIcon = meta.icon;
    const isVideo = appointment.type === 'video' || appointment.type === 'telemedicine';
    const busy = busyId === appointment.id;
    const started = date.getTime() <= Date.now();
    const canConfirm = status === 'pending';
    const canStart = status === 'confirmed';
    const canComplete = status === 'in_progress' || (status === 'confirmed' && started);
    const canCancel = ['pending', 'confirmed', 'in_progress'].includes(status) && isUpcoming(appointment);
    return (
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex flex-col items-center justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wide">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
            <span className="text-2xl font-bold leading-none">{date.getDate()}</span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <User className="w-4 h-4 text-slate-400" /> {appointment.patient_name || 'Demo Patient'}
              </h3>
              {isToday(appointment) && <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">Today</span>}
              <Badge variant="outline" className={`${meta.cls} gap-1 rounded-full`}>
                <StatusIcon className="w-3.5 h-3.5" /> {meta.label}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                {' · '}{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {isVideo ? <Video className="w-4 h-4 text-slate-400" /> : <MapPin className="w-4 h-4 text-slate-400" />}
                {isVideo ? 'Video visit (simulated)' : 'In person'}
              </span>
              {appointment.reason && <span className="inline-flex items-center gap-1.5"><MessageSquare className="w-4 h-4 text-slate-400" /> {appointment.reason}</span>}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Visit ID: {appointment.id}</p>
            {status === 'cancelled' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">Cancelled visit</p>
            )}
            {status === 'confirmed' && !started && (
              <p className="text-xs text-slate-500 dark:text-slate-400">You can start the simulated consultation now, or wait for the scheduled time.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
          {canConfirm && (
            <Button variant="outline" className="rounded-full" disabled={busy} onClick={() => void setStatus(appointment, 'confirmed', 'confirmed')}>
              <CheckCircle className="mr-2 h-4 w-4 text-emerald-600" /> Confirm request
            </Button>
          )}
          {canStart && (
            <Button className="rounded-full bg-blue-600 hover:bg-blue-700" disabled={busy} onClick={() => void setStatus(appointment, 'in_progress', 'started')}>
              <Video className="mr-2 h-4 w-4" /> Start consultation
            </Button>
          )}
          {status === 'in_progress' && (
            <Link to={`/video-call?appointment=${encodeURIComponent(appointment.id)}`}>
              <Button className="rounded-full bg-blue-600 hover:bg-blue-700"><Video className="mr-2 h-4 w-4" /> Open consultation</Button>
            </Link>
          )}
          {canComplete && (
            <Button variant="outline" className="rounded-full" disabled={busy} onClick={() => void setStatus(appointment, 'completed', 'completed')}>
              <CheckCircle className="mr-2 h-4 w-4" /> Mark completed
            </Button>
          )}
          {status === 'completed' && (
            <Link to={`/doctor/records?appointment=${encodeURIComponent(appointment.id)}`}>
              <Button variant="outline" className="rounded-full"><FileText className="mr-2 h-4 w-4" /> Write / share visit summary</Button>
            </Link>
          )}
          {canCancel && (
            <Button variant="ghost" className="rounded-full text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-500/10"
              disabled={busy} onClick={() => void setStatus(appointment, 'cancelled', 'cancelled')}>
              <XCircle className="mr-2 h-4 w-4" /> Cancel
            </Button>
          )}
          <Link to={`/doctor/messages?patient=${encodeURIComponent(appointment.patient_id || '')}`}>
            <Button variant="ghost" className="rounded-full"><MessageSquare className="mr-2 h-4 w-4" /> Message</Button>
          </Link>
        </div>
      </div>
    );
  };

  const Empty = ({ icon: Icon, title, text }: { icon: any; title: string; text: string }) => (
    <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
      <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-slate-300" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
      <p className="text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  );

  return (
    <PatientShell
      title="My Schedule"
      subtitle="Only your visits. Confirm requests, run the simulated consultation, complete the visit and share a sample summary."
      backTo="/doctor/dashboard"
      backLabel="Back to dashboard"
      actions={
        <Button variant="outline" className="rounded-full" onClick={() => void load()}>
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      }
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Flow: confirm the request → start consultation → complete the visit → write and sign a sample summary. The patient then reads it in Medical records.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[['Today', today.length], ['Upcoming', upcoming.length], ['Requests to confirm', filtered.filter((a) => a.status === 'pending').length], ['Completed', filtered.filter((a) => a.status === 'completed').length]].map(([label, value]) => (
          <div key={label as string} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input placeholder="Search by patient or reason..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" aria-label="Search visits" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-[190px] rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" aria-label="Filter by status">
            <Filter className="mr-2 h-4 w-4 text-slate-400" /><SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="pending">Requested</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="in_progress">In consultation</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[0, 1].map((i) => <div key={i} className="h-40 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}</div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab} className="space-y-5">
          <TabsList className="grid w-full grid-cols-4 h-12 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 p-1">
            <TabsTrigger value="upcoming" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Upcoming ({byTab('upcoming').length})</TabsTrigger>
            <TabsTrigger value="today" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Today ({byTab('today').length})</TabsTrigger>
            <TabsTrigger value="past" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Past ({byTab('past').length})</TabsTrigger>
            <TabsTrigger value="cancelled" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Cancelled ({byTab('cancelled').length})</TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming" className="space-y-4">
            {byTab('upcoming').length > 0 ? byTab('upcoming').map((a) => <AppointmentCard key={a.id} appointment={a} />) : <Empty icon={Calendar} title="No upcoming appointments" text="New patient bookings will show up here." />}
          </TabsContent>
          <TabsContent value="today" className="space-y-4">
            {byTab('today').length > 0 ? byTab('today').map((a) => <AppointmentCard key={a.id} appointment={a} />) : <Empty icon={Clock} title="Nothing scheduled today" text="Your visits for today will appear here." />}
          </TabsContent>
          <TabsContent value="past" className="space-y-4">
            {byTab('past').length > 0 ? byTab('past').map((a) => <AppointmentCard key={a.id} appointment={a} />) : <Empty icon={Clock} title="No past appointments" text="Completed visits will appear here." />}
          </TabsContent>
          <TabsContent value="cancelled" className="space-y-4">
            {byTab('cancelled').length > 0 ? byTab('cancelled').map((a) => <AppointmentCard key={a.id} appointment={a} />) : <Empty icon={XCircle} title="No cancelled appointments" text="Cancelled visits will appear here." />}
          </TabsContent>
        </Tabs>
      )}
    </PatientShell>
  );
}
