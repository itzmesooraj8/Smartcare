import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import {
  Camera, CameraOff, Mic, MicOff, PhoneOff, Info, Calendar, FileText, ShieldAlert,
  Loader2, CheckCircle2, Stethoscope, Video,
} from 'lucide-react';

type Appt = {
  id: string; appointment_id?: string; appointment_time: string; doctor_name?: string; patient_name?: string;
  doctor_id?: string; patient_id?: string; reason?: string; type?: string; status?: string;
};

/**
 * Simulated consultation room. Bound to one appointment id.
 * No WebRTC/LiveKit connection is made. The camera shows only the local user.
 */
export default function VideoCallPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isDoctor = user?.role === 'doctor';
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointment') || '';

  const [appt, setAppt] = useState<Appt | null>(null);
  const [visitList, setVisitList] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'precall' | 'joined' | 'ended'>('precall');
  const [busy, setBusy] = useState(false);

  const [camState, setCamState] = useState<'idle' | 'on' | 'off' | 'blocked'>('idle');
  const [camError, setCamError] = useState('');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [intake, setIntake] = useState('');

  const stopTracks = () => {
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };
  useEffect(() => stopTracks, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (appointmentId) {
        const res: any = await api.get(`/appointments/${encodeURIComponent(appointmentId)}`);
        setAppt(res.data || null);
        try { setIntake(sessionStorage.getItem(`intake_${appointmentId}`) || ''); } catch { /* ignore */ }
      } else {
        const res: any = await api.get('/appointments');
        const list: Appt[] = Array.isArray(res.data) ? res.data : [];
        setVisitList(list.filter((a) => ['confirmed', 'in_progress'].includes(a.status || '')).sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time)));
      }
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load this visit.');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => { void load(); }, [load]);

  const startCamera = async () => {
    setCamState('idle');
    setCamError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamState('blocked');
        setCamError('This browser cannot open the camera here. You can continue with audio only.');
        return;
      }
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
      s.getVideoTracks().forEach((t) => { t.enabled = camOn; });
      s.getAudioTracks().forEach((t) => { t.enabled = micOn; });
      setCamState('on');
    } catch (e: any) {
      const name = String(e?.name || '');
      setCamState('blocked');
      setCamError(name === 'NotFoundError' || name === 'DevicesNotFoundError'
        ? 'No camera or microphone was found. You can continue without a preview.'
        : 'Camera and microphone access is blocked. You can continue without a preview.');
    }
  };

  const join = async () => {
    if (!appt || busy) return;
    setBusy(true);
    try {
      if (isDoctor && appt.status === 'confirmed') {
        await api.patch(`/appointments/${appt.id}`, { status: 'in_progress' });
        setAppt({ ...appt, status: 'in_progress' });
      }
      setPhase('joined');
      if (camState === 'idle') void startCamera();
    } catch (e: any) {
      toast({ title: 'Could not start the consultation', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusy(false);
    }
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    streamRef.current?.getVideoTracks().forEach((t) => { t.enabled = next; });
  };
  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = next; });
  };

  const endConsultation = async () => {
    stopTracks();
    if (isDoctor && appt) {
      try {
        await api.patch(`/appointments/${appt.id}`, { status: 'completed' });
        setAppt({ ...appt, status: 'completed' });
        toast({ title: 'Visit completed', description: 'Now write and sign the sample visit summary to share it with the patient.' });
      } catch (e: any) {
        toast({ title: 'Could not complete the visit', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
      }
    }
    setPhase('ended');
  };

  const backTo = isDoctor ? '/doctor/appointments' : '/patient/appointments';

  if (loading) {
    return <PatientShell title="Consultation room" subtitle="Loading your sample visit..." backTo={backTo} backLabel="Back to appointments"><div className="h-48 rounded-3xl bg-slate-100 dark:bg-zinc-800 animate-pulse" /></PatientShell>;
  }

  if (!appointmentId) {
    return (
      <PatientShell title="Consultation room" subtitle="Choose a confirmed visit to open its simulated room." backTo={backTo} backLabel="Back to appointments">
        <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <p>Every room belongs to one visit. This demo has no real video connection.</p>
        </div>
        {visitList.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
            <Video className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900 dark:text-white">No confirmed visits</h3>
            <p className="text-sm text-slate-500 mt-1">{isDoctor ? 'Confirm a request in My Schedule first.' : 'A doctor must confirm your visit first.'}</p>
            <Link to={backTo} className="inline-block mt-4"><Button variant="outline" className="rounded-full">Go to appointments</Button></Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {visitList.map((a) => (
              <li key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{isDoctor ? (a.patient_name || 'Demo Patient') : (a.doctor_name || 'Doctor')}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{new Date(a.appointment_time).toLocaleString()} · {a.reason || 'Consultation'} · {(a.status || '').replace('_', ' ')}</div>
                  <div className="text-xs text-slate-400">Visit ID: {a.id}</div>
                </div>
                <div className="flex gap-2">
                  <Link to={`/waiting-room?appointment=${encodeURIComponent(a.id)}`}><Button variant="outline" className="rounded-full">Pre-call room</Button></Link>
                  <Link to={`/video-call?appointment=${encodeURIComponent(a.id)}`}><Button className="rounded-full bg-blue-600 hover:bg-blue-700">Open room</Button></Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PatientShell>
    );
  }

  if (error || !appt) {
    return (
      <PatientShell title="Consultation room" backTo={backTo} backLabel="Back to appointments">
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
          <p>{error || 'This visit was not found.'}</p>
          <Button variant="outline" className="rounded-full" onClick={() => void load()}>Retry</Button>
        </div>
      </PatientShell>
    );
  }

  const otherName = isDoctor ? (appt.patient_name || 'Demo Patient') : (appt.doctor_name || 'Doctor');

  return (
    <PatientShell
      title={`Simulated consultation · visit ${appt.id}`}
      subtitle={`${otherName} · ${new Date(appt.appointment_time).toLocaleString()} · ${appt.reason || 'Consultation'}`}
      backTo={backTo}
      backLabel="Back to appointments"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
        <p><strong>Simulated room.</strong> No other person is connected and no video leaves this device. This demo gives no medical advice and cannot handle emergencies. For an emergency, call your local emergency number.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative aspect-video rounded-3xl overflow-hidden bg-slate-950 border border-slate-800">
            {phase === 'joined' && camState === 'on' ? (
              <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover -scale-x-100 ${camOn ? '' : 'opacity-20'}`} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <div className="w-20 h-20 rounded-full bg-blue-500/15 border border-blue-400/20 flex items-center justify-center mb-4">
                  {phase === 'ended' ? <CheckCircle2 className="w-9 h-9 text-emerald-400" />
                    : camState === 'blocked' ? <CameraOff className="w-9 h-9 text-rose-300" />
                      : phase === 'joined' ? <Loader2 className="w-9 h-9 text-blue-300 animate-spin" />
                        : <Stethoscope className="w-9 h-9 text-blue-300" />}
                </div>
                <p className="font-semibold text-white">
                  {phase === 'ended' ? 'Consultation ended' : camState === 'blocked' ? 'No camera preview' : phase === 'joined' ? 'Waiting for your camera...' : 'Ready to join'}
                </p>
                <p className="text-sm text-slate-400 mt-1 max-w-sm">
                  {phase === 'ended' ? (isDoctor ? 'The visit is completed. Next step: write and sign the sample summary.' : 'The simulated room is closed. The doctor will share a sample summary after the visit.')
                    : camState === 'blocked' ? camError
                      : phase === 'joined' ? otherName + ' is a sample profile. This demo does not connect real people.'
                        : `${otherName} is the other participant in this sample visit.`}
                </p>
              </div>
            )}

            {phase === 'joined' && (
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/85 text-white"><span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> In simulated consultation</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/50 text-white/90">You ({isDoctor ? 'doctor' : 'patient'})</span>
              </div>
            )}
            {phase === 'joined' && (
              <div className="absolute bottom-3 right-3 w-32 sm:w-44 aspect-video rounded-xl bg-slate-900/90 border border-white/15 flex flex-col items-center justify-center text-center p-2">
                <div className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center mb-1"><Stethoscope className="w-4 h-4" /></div>
                <span className="text-[11px] text-slate-300 leading-tight">{otherName}</span>
                <span className="text-[10px] text-slate-500">Sample placeholder</span>
              </div>
            )}
          </div>

          {/* Controls */}
          {phase === 'joined' && (
            <div className="flex flex-wrap items-center justify-center gap-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4">
              <Button variant="outline" className="rounded-full" onClick={toggleMic} aria-pressed={!micOn}>
                {micOn ? <Mic className="w-4 h-4 mr-2" /> : <MicOff className="w-4 h-4 mr-2" />} {micOn ? 'Mute' : 'Unmute'}
              </Button>
              <Button variant="outline" className="rounded-full" onClick={toggleCam} aria-pressed={!camOn} disabled={camState !== 'on'}>
                {camOn ? <Camera className="w-4 h-4 mr-2" /> : <CameraOff className="w-4 h-4 mr-2" />} {camOn ? 'Camera off' : 'Camera on'}
              </Button>
              {camState === 'blocked' && <Button variant="outline" className="rounded-full" onClick={() => void startCamera()}>Retry camera</Button>}
              <Button variant="destructive" className="rounded-full" onClick={() => void endConsultation()}>
                <PhoneOff className="w-4 h-4 mr-2" /> {isDoctor ? 'End visit & complete' : 'Leave room'}
              </Button>
            </div>
          )}

          {phase === 'precall' && (
            <div className="flex flex-wrap gap-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4">
              <Button onClick={() => void join()} disabled={busy || appt.status === 'cancelled'} className="rounded-full bg-blue-600 hover:bg-blue-700">
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Video className="w-4 h-4 mr-2" />}
                {isDoctor && appt.status === 'confirmed' ? 'Start consultation' : 'Join simulated room'}
              </Button>
              <Link to={`/waiting-room?appointment=${encodeURIComponent(appt.id)}`}>
                <Button variant="outline" className="rounded-full">Pre-call device check</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Visit panel */}
        <aside className="space-y-4">
          <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 space-y-3">
            <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2"><Calendar className="w-4 h-4 text-blue-500" /> Visit details</h2>
            <dl className="text-sm space-y-2">
              <div><dt className="text-slate-500 dark:text-slate-400">Visit ID</dt><dd className="font-medium text-slate-900 dark:text-white">{appt.id}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">{isDoctor ? 'Patient' : 'Doctor'}</dt><dd className="font-medium text-slate-900 dark:text-white">{otherName}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">When</dt><dd className="font-medium text-slate-900 dark:text-white">{new Date(appt.appointment_time).toLocaleString()}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Reason</dt><dd className="font-medium text-slate-900 dark:text-white">{appt.reason || 'Consultation'}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Status</dt><dd className="font-medium text-slate-900 dark:text-white capitalize">{(appt.status || '').replace('_', ' ')}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Mode</dt><dd className="font-medium text-slate-900 dark:text-white">{appt.type === 'video' ? 'Video (simulated)' : 'In person'}</dd></div>
            </dl>
          </div>

          {!isDoctor && intake && (
            <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 space-y-1">
              <h2 className="font-semibold text-slate-900 dark:text-white text-sm">Your pre-call note (sample)</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{intake}</p>
            </div>
          )}

          {phase === 'ended' && isDoctor && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-3xl p-5 space-y-3">
              <h2 className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-2"><FileText className="w-4 h-4" /> Next step</h2>
              <p className="text-sm text-blue-900/80 dark:text-blue-200/80">Write and sign a sample visit summary. The patient then reads it in Medical records.</p>
              <Button className="rounded-full bg-blue-600 hover:bg-blue-700 w-full" onClick={() => navigate(`/doctor/records?appointment=${encodeURIComponent(appt.id)}`)}>
                Write visit summary
              </Button>
            </div>
          )}
          {phase === 'ended' && !isDoctor && (
            <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-3xl p-5 space-y-3">
              <h2 className="font-semibold text-blue-900 dark:text-blue-200">What happens next</h2>
              <p className="text-sm text-blue-900/80 dark:text-blue-200/80">The demo doctor completes the visit and signs a sample summary. It appears in your Medical records and notifications.</p>
              <div className="flex flex-wrap gap-2">
                <Link to="/patient/medical-records"><Button variant="outline" className="rounded-full">Medical records</Button></Link>
                <Link to="/patient/appointments"><Button variant="outline" className="rounded-full">My appointments</Button></Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </PatientShell>
  );
}
