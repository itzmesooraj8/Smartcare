import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar as CalendarIcon, ArrowRight, ArrowLeft, Check, AlertCircle,
  Stethoscope, Video, MapPin, Clock, HeartPulse, Sparkles, Info,
} from 'lucide-react';
import PatientShell from '@/components/layout/PatientShell';
import { useToast } from '@/hooks/use-toast';
import api, { getDoctors } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const SERVICES = [
  { id: 'General', name: 'General consultation', desc: 'Check-ups and common health questions', icon: Stethoscope, mins: '30 min' },
  { id: 'Specialist', name: 'Specialist visit', desc: 'See a doctor for a specific concern', icon: HeartPulse, mins: '30 min' },
];

type Slot = { value: string; label: string; available: boolean; reason?: string };

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AppointmentBookingPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rescheduleId = searchParams.get('reschedule');

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    service: 'General',
    doctor: '',
    date: '',
    time: '',
    reason: '',
    visitType: 'in-person' as 'in-person' | 'video',
  });
  const [original, setOriginal] = useState<any>(null);
  const [doctors, setDoctors] = useState<Array<any>>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [timezone, setTimezone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(true);

  const fetchDoctors = async () => {
    setError(null);
    setLoadingDoctors(true);
    try {
      const data = await getDoctors();
      if (!mountedRef.current) return;
      setDoctors(Array.isArray(data) ? data : []);
    } catch {
      if (mountedRef.current) setError('Failed to load sample doctors. Please try again.');
    } finally {
      if (mountedRef.current) setLoadingDoctors(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    void fetchDoctors();
    return () => { mountedRef.current = false; };
  }, []);

  // Preselect the doctor when the link carries ?doctor=<id>
  useEffect(() => {
    const wanted = searchParams.get('doctor');
    if (!wanted || rescheduleId || !doctors.length) return;
    if (doctors.some((d) => String(d.id) === wanted)) {
      setFormData((prev) => (prev.doctor ? prev : { ...prev, doctor: wanted }));
    }
  }, [doctors, searchParams, rescheduleId]);

  // Load the existing appointment when rescheduling.
  useEffect(() => {
    if (!rescheduleId) return;
    api.get(`/appointments/${encodeURIComponent(rescheduleId)}`)
      .then((res: any) => {
        const a = res.data;
        if (!a) return;
        const d = new Date(a.appointment_time);
        const pad = (n: number) => String(n).padStart(2, '0');
        setOriginal(a);
        setFormData({
          service: a.service === 'Specialist' ? 'Specialist' : 'General',
          doctor: String(a.doctor_id),
          date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
          time: '',
          reason: a.reason || '',
          visitType: a.type === 'video' ? 'video' : 'in-person',
        });
        setCurrentStep(2);
      })
      .catch(() => {
        toast({ title: 'Could not load that visit', description: 'It may be cancelled or belong to another patient.', variant: 'destructive' } as any);
        navigate('/patient/appointments');
      });
  }, [rescheduleId, navigate, toast]);

  const fetchSlots = useCallback(async (doctorId: string, date: string) => {
    if (!doctorId || !date) { setSlots([]); return; }
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const params: any = { date };
      if (rescheduleId) params.exclude = rescheduleId;
      const res: any = await api.get(`/doctors/${encodeURIComponent(doctorId)}/slots`, { params });
      setSlots(Array.isArray(res.data?.slots) ? res.data.slots : []);
      setTimezone(res.data?.timezone || '');
    } catch (e: any) {
      setSlots([]);
      setSlotsError(e?.response?.data?.detail || 'Could not load sample time slots.');
    } finally {
      setSlotsLoading(false);
    }
  }, [rescheduleId]);

  useEffect(() => {
    if (formData.doctor && formData.date) void fetchSlots(formData.doctor, formData.date);
    else setSlots([]);
  }, [formData.doctor, formData.date, fetchSlots]);

  const set = (field: string, value: any) => setFormData((prev) => ({ ...prev, [field]: value }));

  const selectedDoctor = doctors.find((d) => String(d.id) === formData.doctor);
  const selectedService = SERVICES.find((s) => s.id === formData.service);
  const selectedSlot = slots.find((s) => s.value === formData.time);

  const canNext = useMemo(() => {
    if (currentStep === 1) return !!formData.service && !!formData.doctor;
    if (currentStep === 2) return !!formData.date && !!formData.time && !!selectedSlot?.available;
    return true;
  }, [currentStep, formData.service, formData.doctor, formData.date, formData.time, selectedSlot]);

  const nextStep = () => {
    if (!canNext) {
      if (currentStep === 1) toast({ title: 'Choose a service and a doctor', description: 'Both are needed to continue.' });
      if (currentStep === 2) toast({ title: 'Choose an open time slot', description: 'Both a date and an open time are needed to continue.' });
      return;
    }
    setCurrentStep((c) => Math.min(3, c + 1));
  };
  const prevStep = () => setCurrentStep((c) => Math.max(1, c - 1));

  const bookingTime = useMemo(() => {
    if (!formData.date || !formData.time) return null;
    const [y, m, d] = formData.date.split('-').map(Number);
    const [hh, mm] = formData.time.split(':').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  }, [formData.date, formData.time]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Enter must never book before the review step.
    if (currentStep < 3) { nextStep(); return; }
    if (submitting) return;
    try {
      if (!selectedDoctor) throw new Error('Please select a doctor');
      if (!bookingTime || !Number.isFinite(bookingTime.getTime())) throw new Error('Please select date and time');
      if (bookingTime.getTime() <= Date.now()) throw new Error('Please choose a future date and time.');
      if (selectedDoctor.visitMode === 'In person' && formData.visitType === 'video') throw new Error('This sample doctor offers in-person visits only.');
      setSubmitting(true);
      const payload: any = {
        doctor_id: String(formData.doctor),
        appointment_time: bookingTime.toISOString(),
        reason: formData.reason.trim() || 'General consultation',
        type: formData.visitType,
        service: formData.service,
      };
      let res: any;
      if (rescheduleId) {
        res = await api.patch(`/appointments/${encodeURIComponent(rescheduleId)}`, payload);
        toast({
          title: 'Appointment rescheduled',
          description: res.data?.status === 'confirmed'
            ? 'The same visit moved to the new time and is confirmed.'
            : 'The same visit moved to the new time. It waits for the doctor to confirm.',
        });
      } else {
        res = await api.post('/appointments', payload);
        toast({
          title: res.data?.status === 'confirmed' ? 'Appointment confirmed' : 'Booking request sent',
          description: res.data?.status === 'confirmed'
            ? 'Auto-confirm is on, so this visit is confirmed. See it in Appointments.'
            : 'The doctor will confirm this request. See it in Appointments.',
        });
      }
      navigate('/patient/appointments');
    } catch (err: any) {
      toast({
        title: rescheduleId ? 'Reschedule failed' : 'Booking failed',
        description: err?.response?.data?.detail || err?.message || 'Please try again.',
        variant: 'destructive',
      } as any);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { n: 1, label: 'Service & doctor' },
    { n: 2, label: 'Date & time' },
    { n: 3, label: 'Review' },
  ];

  return (
    <PatientShell
      title={rescheduleId ? 'Reschedule appointment' : 'Book an appointment'}
      subtitle={rescheduleId
        ? `Changing the same visit (${rescheduleId}). Nothing is booked until you press Confirm.`
        : 'Choose a sample doctor and an open slot. Review the details before you confirm.'}
      backTo="/patient/appointments"
      backLabel="Back to appointments"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Sample data only. Times use your local timezone{timezone ? ` (${timezone})` : ''}. A new request waits for the clinician unless admin auto-confirm is on. In this demo the site has no real healthcare backend.</p>
      </div>

      {/* Stepper */}
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 shadow-sm">
        <ol className="flex items-center" aria-label="Booking steps">
          {steps.map((s, i) => {
            const done = currentStep > s.n;
            const active = currentStep === s.n;
            return (
              <React.Fragment key={s.n}>
                <li className="flex items-center gap-2.5 min-w-0" aria-current={active ? 'step' : undefined}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${done ? 'bg-emerald-500 text-white' : active ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-500'}`}>
                    {done ? <Check className="w-4 h-4" /> : s.n}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block truncate ${active ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{s.label}</span>
                </li>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-3 rounded ${currentStep > s.n ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-white/10'}`} />}
              </React.Fragment>
            );
          })}
        </ol>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-7 shadow-sm">
          {/* Step 1 */}
          {currentStep === 1 && (
            <div className="space-y-7">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">What kind of visit do you need?</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  {SERVICES.map((s) => {
                    const active = formData.service === s.id;
                    return (
                      <button key={s.id} type="button" onClick={() => set('service', s.id)} aria-pressed={active}
                        className={`text-left p-4 rounded-2xl border transition-all ${active ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/10 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-white/10 hover:border-blue-300'}`}>
                        <div className="flex items-center justify-between">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-500'}`}>
                            <s.icon className="w-5 h-5" />
                          </div>
                          {active && <Check className="w-5 h-5 text-blue-600" />}
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white mt-3">{s.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.desc}</div>
                        <div className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-2 inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {s.mins}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Choose your doctor</h2>
                {loadingDoctors ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
                  </div>
                ) : error ? (
                  <div className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2"><AlertCircle size={20} /><span>{error}</span></div>
                    <Button type="button" variant="outline" size="sm" onClick={() => void fetchDoctors()}>Retry</Button>
                  </div>
                ) : doctors.length === 0 ? (
                  <div className="mt-4 p-8 rounded-2xl bg-slate-50 dark:bg-white/5 border border-dashed border-slate-300 dark:border-white/10 text-center text-slate-500">
                    No sample doctors are available right now.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    {doctors.map((d) => {
                      const active = formData.doctor === String(d.id);
                      return (
                        <button key={d.id} type="button" onClick={() => { set('doctor', String(d.id)); set('time', ''); }} aria-pressed={active}
                          className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-all ${active ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/10 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-white/10 hover:border-blue-300'}`}>
                          {d.avatar || d.image ? (
                            <img src={d.avatar || d.image} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">{(d.full_name || d.name || 'D').slice(0, 1)}</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">{d.full_name || d.name}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{d.specialty || d.specialization}</div>
                            {d.location && <div className="text-xs text-slate-400 truncate mt-0.5">{d.location}</div>}
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? 'border-blue-600 bg-blue-600' : 'border-slate-300 dark:border-white/20'}`}>
                            {active && <Check className="w-3 h-3 text-white" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2 */}
          {currentStep === 2 && (
            <div className="space-y-7">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Pick a date and an open slot</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {selectedDoctor ? `${selectedDoctor.full_name || selectedDoctor.name} · sample schedule Monday to Friday.` : 'Choose a day from today onward.'}
                </p>
                <label htmlFor="booking-doctor" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mt-5 mb-2">Doctor</label>
                <select id="booking-doctor" value={formData.doctor} onChange={(e) => { set('doctor', e.target.value); set('time', ''); }}
                  className="h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 px-3 text-sm max-w-xs w-full">
                  {doctors.map((d) => <option key={d.id} value={String(d.id)}>{d.full_name || d.name} — {d.specialty || d.specialization}</option>)}
                </select>

                <label htmlFor="booking-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mt-5 mb-2">Date</label>
                <div className="relative max-w-xs">
                  <CalendarIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <Input id="booking-date" type="date" min={todayStr()} value={formData.date}
                    onChange={(e) => { set('date', e.target.value); set('time', ''); }}
                    className="pl-10 rounded-xl border-slate-200 dark:border-white/10 h-11" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Available times</label>
                {!formData.date ? (
                  <p className="text-sm text-slate-500">Select a date to see open sample slots.</p>
                ) : slotsLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 rounded-xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
                  </div>
                ) : slotsError ? (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between gap-3">
                    <span>{slotsError}</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => void fetchSlots(formData.doctor, formData.date)}>Retry</Button>
                  </div>
                ) : slots.length === 0 ? (
                  <p className="text-sm text-slate-500">No slots for this date.</p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {slots.map((t) => {
                        const active = formData.time === t.value;
                        return (
                          <button key={t.value} type="button" disabled={!t.available}
                            title={t.available ? undefined : t.reason}
                            aria-pressed={active}
                            onClick={() => set('time', t.value)}
                            className={`h-11 rounded-xl border text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 disabled:border-slate-200 dark:disabled:bg-white/5 dark:disabled:text-slate-500 ${active ? 'bg-blue-600 text-white border-blue-600 shadow' : t.available ? 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-blue-400' : ''}`}>
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Grey slots are closed, in the past, or already booked.</p>
                  </>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Visit type</label>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  {([
                    { v: 'in-person', label: 'In person', icon: MapPin },
                    { v: 'video', label: 'Video visit (simulated)', icon: Video },
                  ] as const).map((o) => {
                    const active = formData.visitType === o.v;
                    const disabled = o.v === 'video' && selectedDoctor?.visitMode === 'In person';
                    return (
                      <button key={o.v} type="button" disabled={disabled} aria-pressed={active}
                        onClick={() => set('visitType', o.v)}
                        title={disabled ? 'This sample doctor offers in-person visits only.' : undefined}
                        className={`flex items-center justify-center gap-2 h-12 rounded-xl border font-medium transition-all disabled:opacity-50 ${active ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-blue-300'}`}>
                        <o.icon className="w-4 h-4" /> {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Review and confirm</h2>

              <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="p-5 bg-gradient-to-br from-blue-600 to-teal-600 text-white flex items-center gap-4">
                  {selectedDoctor?.avatar || selectedDoctor?.image ? (
                    <img src={selectedDoctor.avatar || selectedDoctor.image} alt="" className="w-14 h-14 rounded-full object-cover border-2 border-white/40" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center"><Stethoscope className="w-6 h-6" /></div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-lg truncate">{selectedDoctor?.full_name || selectedDoctor?.name || 'Selected doctor'}</div>
                    <div className="text-blue-100 text-sm">{selectedDoctor?.specialty || selectedDoctor?.specialization}</div>
                  </div>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-100 dark:bg-white/5">
                  {[
                    { icon: CalendarIcon, label: 'Date', value: bookingTime ? bookingTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '—' },
                    { icon: Clock, label: 'Time', value: selectedSlot ? `${selectedSlot.label} (local time)` : '—' },
                    { icon: Sparkles, label: 'Service', value: selectedService?.name || '—' },
                    { icon: formData.visitType === 'video' ? Video : MapPin, label: 'Visit type', value: formData.visitType === 'video' ? 'Video visit (simulated)' : 'In person' },
                  ].map((row) => (
                    <div key={row.label} className="bg-white dark:bg-zinc-900/70 p-4 flex items-center gap-3">
                      <row.icon className="w-4 h-4 text-blue-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{row.label}</div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{row.value}</div>
                      </div>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <label htmlFor="booking-reason" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Reason for visit <span className="text-slate-400 font-normal">(optional)</span></label>
                <Textarea id="booking-reason" value={formData.reason} onChange={(e) => set('reason', e.target.value)}
                  placeholder="Tell your doctor what you would like to discuss (sample text only)..." rows={3}
                  className="rounded-xl border-slate-200 dark:border-white/10 resize-none" />
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {rescheduleId ? 'Confirm moves this existing visit. Its ID does not change.' : 'Confirm sends the request. You can cancel or reschedule it before the visit.'}
              </p>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-5 border-t border-slate-100 dark:border-white/5">
            {currentStep > 1 ? (
              <Button type="button" variant="outline" onClick={prevStep} className="rounded-full px-6">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
            ) : <div />}

            {currentStep < 3 ? (
              <Button type="button" onClick={nextStep} disabled={!canNext} className="rounded-full px-7 bg-blue-600 hover:bg-blue-700">
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button type="submit" disabled={submitting} className="rounded-full px-7 bg-blue-600 hover:bg-blue-700 shadow-lg">
                {submitting ? 'Saving...' : rescheduleId ? 'Confirm new time' : 'Confirm booking'} <Check className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </PatientShell>
  );
};

export default AppointmentBookingPage;
