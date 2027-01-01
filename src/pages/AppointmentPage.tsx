import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { getDoctors } from '@/lib/api';
import api from '@/lib/api';
import {
  Calendar, Clock, MapPin, Plus, Search, Filter, Video,
  CheckCircle, XCircle, AlertCircle, MessageSquare, User, RefreshCw,
} from 'lucide-react';

type Appt = {
  id: string;
  doctor_id: string;
  appointment_time: string;
  reason?: string;
  type?: string;
  status?: string;
};

const statusMeta: Record<string, { label: string; cls: string; icon: any }> = {
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20', icon: CheckCircle },
  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20', icon: AlertCircle },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/20', icon: XCircle },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10', icon: CheckCircle },
};

const AppointmentPage = () => {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTab, setSelectedTab] = useState('upcoming');

  const load = async () => {
    setLoading(true);
    try {
      const [apptRes, docs] = await Promise.all([
        (api as any).get('/appointments').then((r: any) => r.data).catch(() => []),
        getDoctors().catch(() => []),
      ]);
      const list = Array.isArray(apptRes) ? apptRes : (apptRes?.data ?? []);
      setAppointments(list);
      setDoctors(Array.isArray(docs) ? docs : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const doctorFor = (appt: Appt) => {
    const raw = String(appt.doctor_id || '');
    return doctors.find((d) => String(d.id) === raw)
      || doctors.find((d) => String(d.full_name || d.name || '').toLowerCase().replace(/^dr\.\s*/, '') === raw.toLowerCase().replace(/^dr\.\s*/, ''));
  };
  const doctorLabel = (appt: Appt) => {
    const d = doctorFor(appt);
    if (d) return d.full_name || d.name;
    const raw = String(appt.doctor_id || 'Doctor');
    return raw.startsWith('Dr.') ? raw : `Dr. ${raw}`;
  };

  const isUpcoming = (a: Appt) => new Date(a.appointment_time).getTime() >= Date.now() && a.status !== 'cancelled' && a.status !== 'completed';
  const isPast = (a: Appt) => new Date(a.appointment_time).getTime() < Date.now() || a.status === 'completed';

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((a) => {
      const d = doctorFor(a);
      const matchesSearch = !q
        || doctorLabel(a).toLowerCase().includes(q)
        || String(d?.specialty || d?.specialization || '').toLowerCase().includes(q)
        || String(a.reason || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, doctors, searchTerm, statusFilter]);

  const byTab = (tab: string) => {
    if (tab === 'upcoming') return filtered.filter(isUpcoming).sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time));
    if (tab === 'past') return filtered.filter((a) => isPast(a) && a.status !== 'cancelled').sort((a, b) => +new Date(b.appointment_time) - +new Date(a.appointment_time));
    return filtered.filter((a) => a.status === 'cancelled');
  };

  const upcoming = byTab('upcoming');
  const next = upcoming[0];

  const AppointmentCard = ({ appointment }: { appointment: Appt }) => {
    const date = new Date(appointment.appointment_time);
    const meta = statusMeta[appointment.status || 'pending'] || statusMeta.pending;
    const StatusIcon = meta.icon;
    const isVideo = appointment.type === 'video' || appointment.type === 'telemedicine';
    const doc = doctorFor(appointment);
    return (
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex flex-col items-center justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wide">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
            <span className="text-2xl font-bold leading-none">{date.getDate()}</span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{isDoctor ? 'Demo Patient' : doctorLabel(appointment)}</h3>
              {!isDoctor && doc && (
                <span className="text-xs text-slate-500 dark:text-slate-400">{doc.specialty || doc.specialization}</span>
              )}
              <Badge variant="outline" className={`${meta.cls} gap-1 capitalize rounded-full`}>
                <StatusIcon className="w-3.5 h-3.5" /> {meta.label}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                {' · '}
                {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {isVideo ? <Video className="w-4 h-4 text-slate-400" /> : <MapPin className="w-4 h-4 text-slate-400" />}
                {isVideo ? 'Video consultation' : (doc?.location || 'In person')}
              </span>
              {appointment.reason && (
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-slate-400" />
                  {appointment.reason}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
          {isUpcoming(appointment) && (
            <>
              {isVideo ? (
                <Link to={isDoctor ? '/video-call' : '/patient/video-call'}>
                  <Button className="rounded-full bg-indigo-600 hover:bg-indigo-700">
                    <Video className="mr-2 h-4 w-4" /> Join video call
                  </Button>
                </Link>
              ) : (
                <Link to="/waiting-room">
                  <Button variant="outline" className="rounded-full">
                    <MapPin className="mr-2 h-4 w-4" /> Visit details
                  </Button>
                </Link>
              )}
              <Link to="/book-appointment">
                <Button variant="outline" className="rounded-full">Reschedule</Button>
              </Link>
              <Link to="/messages">
                <Button variant="ghost" className="rounded-full">
                  <MessageSquare className="mr-2 h-4 w-4" /> Message doctor
                </Button>
              </Link>
            </>
          )}
          {appointment.status === 'pending' && (
            <Link to="/messages">
              <Button variant="outline" className="rounded-full">
                <MessageSquare className="mr-2 h-4 w-4" /> Contact clinic
              </Button>
            </Link>
          )}
          {appointment.status === 'completed' && (
            <Link to="/book-appointment">
              <Button variant="outline" className="rounded-full">
                <Plus className="mr-2 h-4 w-4" /> Book follow-up
              </Button>
            </Link>
          )}
          {appointment.status === 'cancelled' && (
            <Link to="/book-appointment">
              <Button variant="outline" className="rounded-full">
                <RefreshCw className="mr-2 h-4 w-4" /> Book a new visit
              </Button>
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
          <Button className="rounded-full bg-indigo-600 hover:bg-indigo-700">
            <Plus className="mr-2 h-4 w-4" /> Book an appointment
          </Button>
        </Link>
      )}
    </div>
  );

  return (
    <PatientShell
      title="Appointments"
      subtitle={isDoctor ? 'Your schedule and patient visits.' : 'View, manage and join your visits.'}
      actions={
        !isDoctor ? (
          <Link to="/book-appointment">
            <Button size="lg" className="rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/25">
              <Plus className="w-5 h-5 mr-2" /> Book Appointment
            </Button>
          </Link>
        ) : undefined
      }
    >
      {/* Summary */}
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
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{filtered.filter((a) => a.status === 'completed').length}</div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Cancelled</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{filtered.filter((a) => a.status === 'cancelled').length}</div>
        </div>
      </div>

      {/* Search and filter */}
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="Search by doctor, specialty or reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-[190px] rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
            <Filter className="mr-2 h-4 w-4 text-slate-400" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-5">
        <TabsList className="grid w-full grid-cols-3 h-12 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 p-1">
          <TabsTrigger value="upcoming" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">Upcoming ({byTab('upcoming').length})</TabsTrigger>
          <TabsTrigger value="past" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">Past ({byTab('past').length})</TabsTrigger>
          <TabsTrigger value="cancelled" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">Cancelled ({byTab('cancelled').length})</TabsTrigger>
        </TabsList>

        {loading ? (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-40 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <TabsContent value="upcoming" className="space-y-4">
              {byTab('upcoming').length > 0
                ? byTab('upcoming').map((a) => <AppointmentCard key={a.id} appointment={a} />)
                : <Empty icon={Calendar} title="No upcoming appointments" text="You have no scheduled visits right now." cta={!isDoctor} />}
            </TabsContent>

            <TabsContent value="past" className="space-y-4">
              {byTab('past').length > 0
                ? byTab('past').map((a) => <AppointmentCard key={a.id} appointment={a} />)
                : <Empty icon={Clock} title="No past appointments" text="Your visit history will appear here." />}
            </TabsContent>

            <TabsContent value="cancelled" className="space-y-4">
              {byTab('cancelled').length > 0
                ? byTab('cancelled').map((a) => <AppointmentCard key={a.id} appointment={a} />)
                : <Empty icon={XCircle} title="No cancelled appointments" text="You have no cancelled visits." />}
            </TabsContent>
          </>
        )}
      </Tabs>
    </PatientShell>
  );
};

export default AppointmentPage;
