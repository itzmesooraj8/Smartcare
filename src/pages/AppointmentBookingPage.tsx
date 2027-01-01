import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon, ArrowRight, ArrowLeft, Check, AlertCircle,
  Stethoscope, Video, MapPin, Clock, AlertTriangle, HeartPulse, Sparkles,
} from 'lucide-react';
import PatientShell from '@/components/layout/PatientShell';
import { useToast } from '@/hooks/use-toast';
import { bookAppointment, getDoctors } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const SERVICES = [
  { id: 'General', name: 'General consultation', desc: 'Check-ups and common health concerns', icon: Stethoscope, mins: '30 min' },
  { id: 'Specialist', name: 'Specialist visit', desc: 'See a doctor for a specific condition', icon: HeartPulse, mins: '45 min' },
  { id: 'Emergency', name: 'Urgent visit', desc: 'Same-day in-person care', icon: AlertTriangle, mins: '20 min' },
];

const TIME_SLOTS = [
  { value: '09:00', label: '9:00 AM' },
  { value: '09:30', label: '9:30 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '11:00', label: '11:00 AM' },
  { value: '13:00', label: '1:00 PM' },
  { value: '14:00', label: '2:00 PM' },
  { value: '15:30', label: '3:30 PM' },
  { value: '16:00', label: '4:00 PM' },
];

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AppointmentBookingPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    service: '',
    doctor: '',
    date: '',
    time: '',
    reason: '',
    visitType: 'in-person' as 'in-person' | 'video',
  });

  const [doctors, setDoctors] = useState<Array<any>>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mountedRef = useRef(true);

  const fetchDoctors = async () => {
    setError(null);
    setLoadingDoctors(true);
    try {
      const data = await getDoctors();
      if (!mountedRef.current) return;
      if (Array.isArray(data)) {
        setDoctors(data);
        if (data.length > 0) {
          setFormData((s) => (s.doctor ? s : { ...s, doctor: data[0].id?.toString() }));
        }
      } else {
        setDoctors([]);
      }
    } catch (err: any) {
      console.error('Could not fetch doctors', err);
      if (!mountedRef.current) return;
      setError('Failed to load doctors. Please try again.');
    } finally {
      if (mountedRef.current) setLoadingDoctors(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    void fetchDoctors();
    return () => { mountedRef.current = false; };
  }, []);

  const set = (field: string, value: any) => setFormData((prev) => ({ ...prev, [field]: value }));

  const selectedDoctor = doctors.find((d) => d.id?.toString() === formData.doctor);
  const selectedService = SERVICES.find((s) => s.id === formData.service);

  const canNext =
    (currentStep === 1 && !!formData.service && !!formData.doctor)
    || (currentStep === 2 && !!formData.date && !!formData.time);

  const nextStep = () => {
    if (!canNext) {
      if (currentStep === 1) toast({ title: 'Choose a service and a doctor', description: 'Both are needed to continue.' });
      if (currentStep === 2) toast({ title: 'Choose a date and time', description: 'Both are needed to continue.' });
      return;
    }
    setCurrentStep((c) => Math.min(3, c + 1));
  };
  const prevStep = () => setCurrentStep((c) => Math.max(1, c - 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const doctorId = Number(formData.doctor);
      if (!doctorId) throw new Error('Please select a doctor');
      if (!formData.date || !formData.time) throw new Error('Please select date and time');

      setSubmitting(true);
      const appointmentTime = new Date(`${formData.date}T${formData.time}`);
      const visitType = formData.service === 'Emergency' ? 'in-person' : formData.visitType;
      await bookAppointment({
        doctor_id: doctorId,
        appointment_time: appointmentTime.toISOString(),
        reason: formData.reason || undefined,
        type: visitType,
      } as any);
      toast({ title: 'Appointment booked', description: 'Your visit is confirmed. See it in Appointments.' });
      navigate('/patient/appointments');
    } catch (err: any) {
      toast({ title: 'Booking failed', description: err?.message || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { n: 1, label: 'Service & doctor' },
    { n: 2, label: 'Date & time' },
    { n: 3, label: 'Confirm' },
  ];

  return (
    <PatientShell title="Book an appointment" subtitle="Schedule a visit with our specialists in three steps." backTo="/patient/dashboard" backLabel="Back to dashboard">
      {/* Stepper */}
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 shadow-sm">
        <div className="flex items-center">
          {steps.map((s, i) => {
            const done = currentStep > s.n;
            const active = currentStep === s.n;
            return (
              <React.Fragment key={s.n}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${done ? 'bg-emerald-500 text-white' : active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-100 dark:bg-white/10 text-slate-400'}`}>
                    {done ? <Check className="w-4 h-4" /> : s.n}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block truncate ${active ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{s.label}</span>
                </div>
                {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-3 rounded ${currentStep > s.n ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-white/10'}`} />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-7 shadow-sm">
          {/* Step 1 */}
          {currentStep === 1 && (
            <div className="space-y-7">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">What kind of visit do you need?</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Pick a service type, then choose your doctor.</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  {SERVICES.map((s) => {
                    const active = formData.service === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => set('service', s.id)}
                        className={`text-left p-4 rounded-2xl border transition-all ${active ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/40'}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-500'}`}>
                            <s.icon className="w-5 h-5" />
                          </div>
                          {active && <Check className="w-5 h-5 text-indigo-600" />}
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-white mt-3">{s.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.desc}</div>
                        <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-2 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {s.mins}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Choose your doctor</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">All doctors are available for this service.</p>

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
                    No doctors available at the moment.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    {doctors.map((d) => {
                      const active = formData.doctor === d.id?.toString();
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => set('doctor', d.id?.toString())}
                          className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-all ${active ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/40'}`}
                        >
                          {d.avatar || d.image ? (
                            <img src={d.avatar || d.image} alt={d.full_name} className="w-12 h-12 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                              {(d.full_name || d.name || 'D').slice(0, 1)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">{d.full_name || d.name}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{d.specialty || d.specialization}</div>
                            {d.location && <div className="text-xs text-slate-400 truncate mt-0.5">{d.location}</div>}
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 dark:border-white/20'}`}>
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
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Pick a date and time</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Choose a day from today onward, then select an open slot.</p>

                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mt-5 mb-2">Date</label>
                <div className="relative max-w-xs">
                  <CalendarIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <Input
                    type="date"
                    min={todayStr()}
                    value={formData.date}
                    onChange={(e) => set('date', e.target.value)}
                    className="pl-10 rounded-xl border-slate-200 dark:border-white/10 h-11"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Available times</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TIME_SLOTS.map((t) => {
                    const active = formData.time === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => set('time', t.value)}
                        className={`h-11 rounded-xl border text-sm font-semibold transition-all ${active ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/25' : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-white/5'}`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formData.service !== 'Emergency' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Visit type</label>
                  <div className="grid grid-cols-2 gap-3 max-w-md">
                    {([
                      { v: 'in-person', label: 'In person', icon: MapPin },
                      { v: 'video', label: 'Video visit', icon: Video },
                    ] as const).map((o) => {
                      const active = formData.visitType === o.v;
                      return (
                        <button
                          key={o.v}
                          type="button"
                          onClick={() => set('visitType', o.v)}
                          className={`flex items-center justify-center gap-2 h-12 rounded-xl border font-medium transition-all ${active ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-300'}`}
                        >
                          <o.icon className="w-4 h-4" /> {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Review and confirm</h2>

              <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="p-5 bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center gap-4">
                  {selectedDoctor?.avatar || selectedDoctor?.image ? (
                    <img src={selectedDoctor.avatar || selectedDoctor.image} alt="" className="w-14 h-14 rounded-full object-cover border-2 border-white/40" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center"><Stethoscope className="w-6 h-6" /></div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-lg truncate">{selectedDoctor?.full_name || selectedDoctor?.name || 'Selected doctor'}</div>
                    <div className="text-indigo-100 text-sm">{selectedDoctor?.specialty || selectedDoctor?.specialization}</div>
                  </div>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-100 dark:bg-white/5">
                  {[
                    { icon: CalendarIcon, label: 'Date', value: formData.date ? new Date(`${formData.date}T${formData.time}`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '—' },
                    { icon: Clock, label: 'Time', value: TIME_SLOTS.find((t) => t.value === formData.time)?.label || '—' },
                    { icon: Sparkles, label: 'Service', value: selectedService?.name || '—' },
                    { icon: formData.visitType === 'video' ? Video : MapPin, label: 'Visit type', value: formData.service === 'Emergency' ? 'In person' : formData.visitType === 'video' ? 'Video visit' : 'In person' },
                  ].map((row) => (
                    <div key={row.label} className="bg-white dark:bg-zinc-900/70 p-4 flex items-center gap-3">
                      <row.icon className="w-4 h-4 text-indigo-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{row.label}</div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{row.value}</div>
                      </div>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Reason for visit <span className="text-slate-400 font-normal">(optional)</span></label>
                <Textarea
                  value={formData.reason}
                  onChange={(e) => set('reason', e.target.value)}
                  placeholder="Tell your doctor what you would like to discuss..."
                  rows={3}
                  className="rounded-xl border-slate-200 dark:border-white/10 resize-none"
                />
              </div>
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
              <Button type="button" onClick={nextStep} className={`rounded-full px-7 bg-indigo-600 hover:bg-indigo-700 ${!canNext ? 'opacity-60' : ''}`}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button type="submit" disabled={submitting} className="rounded-full px-7 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/25">
                {submitting ? 'Booking...' : 'Confirm booking'} <Check className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </PatientShell>
  );
};

export default AppointmentBookingPage;
