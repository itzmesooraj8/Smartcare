import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import {
  Calendar, Clock, MapPin, Plus, Search, Filter, Video, CheckCircle, XCircle,
  AlertCircle, MessageSquare, RefreshCw, CircleDot,
} from 'lucide-react';

type Appt = {
  id: string;
  doctor_id: string;
  doctor_name?: string;
  specialty?: string;
  appointment_time: string;
  reason?: string;
  type?: string;
  status?: string;
  cancellation_reason?: string;
  history?: Array<{ status: string; at: string; by?: string; note?: string; reason?: string }>;
};

const statusMeta: Record<string, { label: string; cls: string; icon: any }> = {
  pending: { label: 'Requested', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20', icon: AlertCircle },
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20', icon: CheckCircle },
  in_progress: { label: 'In consultation', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/20', icon: CircleDot },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10', icon: CheckCircle },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/20', icon: XCircle },
};

const AppointmentPage = () => {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTab, setSelectedTab] = useState('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Appt | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Appt | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/appointments');
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load your appointments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const isUpcoming = (a: Appt) => new Date(a.appointment_time).getTime() >= Date.now() && !['cancelled', 'completed'].includes(a.status || '');
  const isPast = (a: Appt) => a.status === 'completed' || (new Date(a.appointment_time).getTime() < Date.now() && a.status !== 'cancelled');
  const canChange = (a: Appt) => isUpcoming(a) && ['pending', 'confirmed'].includes(a.status || '');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchesSearch = !q
        || String(a.doctor_name || '').toLowerCase().includes(q)
        || String(a.specialty || '').toLowerCase().includes(q)
        || String(a.reason || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [appointments, searchTerm, statusFilter]);

  const byTab = (tab: string) => {
    if (tab === 'upcoming') return filtered.filter(isUpcoming).sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
    if (tab === 'past') return filtered.filter((a) => a.status === 'completed' || (isPast(a) && a.status !== 'cancelled')).sort((a, b) => +new Date(b.appointment_time) - +new Date(a.appointment_time));
    return filtered.filter((a) => a.status === 'cancelled');
  };

  const upcoming = byTab('upcoming');
  const next = upcoming[0];

  const cancelVisit = async () => {
    if (!cancelTarget || busyId) return;
    setBusyId(cancelTarget.id);
    try {
      await api.patch(`/appointments/${cancelTarget.id}`, { status: 'cancelled', cancellation_reason: cancelReason.trim() });
      toast({ title: 'Visit cancelled', description: 'The visit is cancelled. You can book a new time when you are ready.' });
      setCancelTarget(null);
      setCancelReason('');
      await load();
    } catch (e: any) {
      toast({ title: 'Could not cancel', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusyId(null);
    }
  };

  const AppointmentCard = ({ appointment }: { appointment: Appt }) => {
    const date = new Date(appointment.appointment_time);
    const meta = statusMeta[appointment.status || 'pending'] || statusMeta.pending;
    const StatusIcon = meta.icon;
    const isVideo = appointment.type === 'video' || appointment.type === 'telemedicine';
    const joinable = appointment.status === 'in_progress' || (appointment.status === 'confirmed' && isVideo);
    return (
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex flex-col items-center justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wide">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
            <span className="text-2xl font-bold leading-none">{date.getDate()}</span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{appointment.doctor_name || 'Doctor'}</h3>
              {appointment.specialty && <span className="text-xs text-slate-500 dark:text-slate-400">{appointment.specialty}</span>}
              <Badge variant="outline" className={`${meta.cls} gap-1 rounded-full`}>
                <StatusIcon className="w-3.5 h-3.5" /> {meta.label}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                {' · '}{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {isVideo ? <Video className="w-4 h-4 text-slate-400" /> : <MapPin className="w-4 h-4 text-slate-400" />}
                {isVideo ? 'Video visit (simulated)' : 'In person'}
              </span>
              {appointment.reason && (
                <span className="inline-flex items-center gap-1.5"><MessageSquare className="w-4 h-4 text-slate-400" /> {appointment.reason}</span>
              )}
            </div>
            <p className="text-xs text-slate-400">Visit ID: {appointment.id}</p>
            {appointment.status === 'cancelled' && appointment.cancellation_reason && (
              <p className="text-xs text-rose-600 dark:text-rose-400">Reason: {appointment.cancellation_reason}</p>
            )}
            {appointment.status === 'in_progress' && (
              <p className="text-xs text-blue-600 dark:text-blue-400">The consultation has started.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
          {joinable && (
            <Link to={`/video-call?appointment=${encodeURIComponent(appointment.id)}`}>
              <Button className="rounded-full bg-blue-600 hover:bg-blue-700">
                <Video className="mr-2 h-4 w-4" /> {appointment.status === 'in_progress' ? 'Rejoin consultation' : 'Open pre-call room'}
              </Button>
            </Link>
          )}
          {isUpcoming(appointment) && (
            <Link to={`/video-call?appointment=${encodeURIComponent(appointment.id)}&mode=waiting`}>
              <Button variant="outline" className="rounded-full">Waiting room (visit {appointment.id})</Button>
            </Link>
          )}
          {canChange(appointment) && (
            <>
              <Link to={`/book-appointment?reschedule=${encodeURIComponent(appointment.id)}`}>
                <Button variant="outline" className="rounded-full"><RefreshCw className="mr-2 h-4 w-4" /> Reschedule</Button>
              </Link>
              <Button variant="ghost" onClick={() => { setCancelTarget(appointment); setCancelReason(''); }}
                className="rounded-full text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                <XCircle className="mr-2 h-4 w-4" /> Cancel visit
              </Button>
            </>
          )}
          <Button variant="ghost" className="rounded-full" onClick={() => setDetail(appointment)}>Visit details</Button>
          {appointment.doctor_id && (
            <Link to="/patient/messages">
              <Button variant="ghost" className="rounded-full"><MessageSquare className="mr-2 h-4 w-4" /> Message doctor</Button>
            </Link>
          )}
          {appointment.status === 'completed' && (
            <Link to="/patient/medical-records">
              <Button variant="outline" className="rounded-full">Read visit summary</Button>
            </Link>
          )}
          {['completed', 'cancelled'].includes(appointment.status || '') && (
            <Link to="/book-appointment">
              <Button variant="outline" className="rounded-full"><Plus className="mr-2 h-4 w-4" /> Book a new visit</Button>
            </Link>
          )}
        </div>
      </div>
    );
  };

  const Empty = ({ icon: Icon, title, text, cta }: { icon: any; title: string; text: string; cta?: boolean }) => (
    <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
      <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-slate-300" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
      <p className="text-slate-500 dark:text-slate-400 mb-5">{text}</p>
      {cta && (
        <Link to="/book-appointment">
          <Button className="rounded-full bg-blue-600 hover:bg-blue-700"><Plus className="mr-2 h-4 w-4" /> Book an appointment</Button>
        </Link>
      )}
    </div>
  );

  return (
    <PatientShell
      title="Appointments"
      subtitle="View your visits, reschedule or cancel, and join the pre-call room."
      backTo="/patient/dashboard"
      backLabel="Back to dashboard"
      actions={
        <Link to="/book-appointment">
          <Button size="lg" className="rounded-full bg-blue-600 hover:bg-blue-700">
            <Plus className="w-5 h-5 mr-2" /> Book Appointment
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Upcoming</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{upcoming.length}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Next visit</div>
          <div className="text-lg font-bold text-slate-900 dark:text-white mt-1 truncate">
            {next ? new Date(next.appointment_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Completed</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{appointments.filter((a) => a.status === 'completed').length}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cancelled</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{appointments.filter((a) => a.status === 'cancelled').length}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input placeholder="Search by doctor, specialty or reason..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" aria-label="Search appointments" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-[190px] rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" aria-label="Filter by status">
            <Filter className="mr-2 h-4 w-4 text-slate-400" />
            <SelectValue placeholder="Status" />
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
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-5">
          <TabsList className="grid w-full grid-cols-3 h-12 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 p-1">
            <TabsTrigger value="upcoming" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Upcoming ({byTab('upcoming').length})</TabsTrigger>
            <TabsTrigger value="past" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">History ({byTab('past').length})</TabsTrigger>
            <TabsTrigger value="cancelled" className="rounded-xl data-[state=active]:bg-blue-600 data-[state=active]:text-white">Cancelled ({byTab('cancelled').length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {byTab('upcoming').length > 0
              ? byTab('upcoming').map((a) => <AppointmentCard key={a.id} appointment={a} />)
              : <Empty icon={Calendar} title="No upcoming appointments" text="You have no scheduled visits right now." cta />}
          </TabsContent>
          <TabsContent value="past" className="space-y-4">
            {byTab('past').length > 0
              ? byTab('past').map((a) => <AppointmentCard key={a.id} appointment={a} />)
              : <Empty icon={Clock} title="No past appointments" text="Completed visits will appear here." />}
          </TabsContent>
          <TabsContent value="cancelled" className="space-y-4">
            {byTab('cancelled').length > 0
              ? byTab('cancelled').map((a) => <AppointmentCard key={a.id} appointment={a} />)
              : <Empty icon={XCircle} title="No cancelled appointments" text="You have no cancelled visits." />}
          </TabsContent>
        </Tabs>
      )}

      {/* Cancel dialog */}
      <Dialog open={!!cancelTarget} onOpenChange={(o) => { if (!o) setCancelTarget(null); }}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Cancel this visit?</DialogTitle>
            <DialogDescription>
              {cancelTarget ? `${cancelTarget.doctor_name || 'Doctor'} · ${new Date(cancelTarget.appointment_time).toLocaleString()}` : ''}
              {' '}This frees the slot for others. You can book a new visit later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <label htmlFor="cancel-reason" className="text-sm font-medium">Reason (optional)</label>
            <Textarea id="cancel-reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Example: I need a different time." rows={2} className="rounded-xl resize-none" />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setCancelTarget(null)} disabled={busyId === cancelTarget?.id}>Keep visit</Button>
            <Button variant="destructive" className="rounded-full" onClick={() => void cancelVisit()} disabled={busyId === cancelTarget?.id}>
              {busyId === cancelTarget?.id ? 'Cancelling...' : 'Yes, cancel visit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Visit details dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => { if (!o) setDetail(null); }}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Visit details</DialogTitle>
            <DialogDescription>Sample visit {detail?.id}. All information here is fictional.</DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-3">
                <div><dt className="text-slate-500">Doctor</dt><dd className="font-medium">{detail.doctor_name}</dd></div>
                <div><dt className="text-slate-500">Status</dt><dd className="font-medium">{(statusMeta[detail.status || 'pending'] || statusMeta.pending).label}</dd></div>
                <div><dt className="text-slate-500">When</dt><dd className="font-medium">{new Date(detail.appointment_time).toLocaleString()}</dd></div>
                <div><dt className="text-slate-500">Type</dt><dd className="font-medium">{detail.type === 'video' ? 'Video (simulated)' : 'In person'}</dd></div>
                <div className="col-span-2"><dt className="text-slate-500">Reason</dt><dd className="font-medium">{detail.reason || '—'}</dd></div>
              </dl>
              <div>
                <h4 className="font-semibold mb-2">Status history</h4>
                <ol className="space-y-2 border-l border-slate-200 dark:border-white/10 pl-3">
                  {(detail.history || []).map((h, i) => (
                    <li key={i} className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold capitalize">{h.status.replace('_', ' ')}</span>
                      {' · '}{new Date(h.at).toLocaleString()}{h.by ? ` · ${h.by}` : ''}
                      {h.note ? ` · ${h.note}` : ''}{h.reason ? ` · ${h.reason}` : ''}
                    </li>
                  ))}
                  {(detail.history || []).length === 0 && <li className="text-xs text-slate-400">No history yet.</li>}
                </ol>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PatientShell>
  );
};

export default AppointmentPage;
