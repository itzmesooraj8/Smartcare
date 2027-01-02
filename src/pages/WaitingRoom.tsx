import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera, Mic, MicOff, VideoOff, ArrowLeft, Wifi, Sun, Headphones, Volume2,
  CheckCircle2, AlertCircle, Loader2, Stethoscope, Calendar, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';

type Appt = { id: string; appointment_time: string; doctor_name?: string; patient_name?: string; reason?: string; type?: string; status?: string };

const WaitingRoom: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [searchParams] = useSearchParams();
  const appointmentId = searchParams.get('appointment') || '';

  const [appt, setAppt] = useState<Appt | null>(null);
  const [visitList, setVisitList] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [status, setStatus] = useState<'idle' | 'requesting' | 'ready' | 'denied' | 'no-device'>('idle');
  const [errorText, setErrorText] = useState('');
  const [volume, setVolume] = useState(0);
  const [intake, setIntake] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopAll = () => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    try { audioCtxRef.current?.close(); } catch { /* ignore */ }
    streamRef.current = null;
    audioCtxRef.current = null;
  };
  useEffect(() => stopAll, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      if (appointmentId) {
        const res: any = await api.get(`/appointments/${encodeURIComponent(appointmentId)}`);
        setAppt(res.data || null);
      } else {
        const res: any = await api.get('/appointments');
        const list: Appt[] = Array.isArray(res.data) ? res.data : [];
        setVisitList(list.filter((a) => !['cancelled', 'completed'].includes(a.status || '')).sort((a, b) => +new Date(a.appointment_time) - +new Date(b.appointment_time)));
      }
    } catch (e: any) {
      setLoadError(e?.response?.data?.detail || 'Could not load this visit.');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => { void load(); }, [load]);

  const setupStream = (s: MediaStream) => {
    streamRef.current = s;
    if (videoRef.current) videoRef.current.srcObject = s;
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(s);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        setVolume(sum / data.length / 255);
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch { /* no audio analyser */ }
  };

  const requestAccess = async () => {
    setStatus('requesting');
    setErrorText('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('no-device');
        setErrorText('This browser does not support camera access here.');
        return;
      }
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setupStream(s);
      setStatus('ready');
    } catch (e: any) {
      const name = String(e?.name || '');
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setStatus('no-device');
        setErrorText('No camera or microphone was found.');
      } else {
        setStatus('denied');
        setErrorText('Camera and microphone access is blocked or unavailable.');
      }
    }
  };

  const cameraOn = !!streamRef.current?.getVideoTracks().some((t) => t.enabled && t.readyState === 'live');
  const micOn = !!streamRef.current?.getAudioTracks().some((t) => t.enabled && t.readyState === 'live');

  const join = () => {
    stopAll();
    try { sessionStorage.setItem(`intake_${appointmentId}`, intake.trim()); } catch { /* ignore */ }
    navigate(`/video-call?appointment=${encodeURIComponent(appointmentId)}`);
  };

  if (loading) {
    return <PatientShell title="Waiting room" subtitle="Loading your sample visit..." backTo={isDoctor ? '/doctor/dashboard' : '/patient/appointments'}><div className="h-48 rounded-3xl bg-slate-100 dark:bg-zinc-800 animate-pulse" /></PatientShell>;
  }

  // No appointment selected: let the user pick their visit, so the room is always bound to one visit.
  if (!appointmentId) {
    return (
      <PatientShell title="Waiting room" subtitle="Pick a visit. The pre-call room belongs to one appointment." backTo={isDoctor ? '/doctor/dashboard' : '/patient/dashboard'} backLabel="Back to dashboard">
        <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <p>The pre-call room checks your camera and microphone on this device. The call is simulated: no video is sent to anyone and no real clinician is connected.</p>
        </div>
        {visitList.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900 dark:text-white">No visits to join</h3>
            <p className="text-sm text-slate-500 mt-1">{isDoctor ? 'New bookings will show up here.' : 'Book a visit first, then come back to test your devices.'}</p>
            {!isDoctor && <Link to="/book-appointment" className="inline-block mt-4"><Button className="rounded-full bg-blue-600 hover:bg-blue-700">Book a visit</Button></Link>}
          </div>
        ) : (
          <ul className="space-y-3">
            {visitList.map((a) => (
              <li key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{isDoctor ? (a.patient_name || 'Demo Patient') : (a.doctor_name || 'Doctor')}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
                    {new Date(a.appointment_time).toLocaleString()} · {a.reason || 'Consultation'} · {(a.status || 'pending').replace('_', ' ')}
                  </div>
                  <div className="text-xs text-slate-400">Visit ID: {a.id}</div>
                </div>
                <Link to={`/waiting-room?appointment=${encodeURIComponent(a.id)}`}>
                  <Button variant="outline" className="rounded-full">
                    {a.status === 'in_progress' ? 'Open consultation' : 'Open pre-call room'}
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PatientShell>
    );
  }

  if (loadError || !appt) {
    return (
      <PatientShell title="Waiting room" backTo={isDoctor ? '/doctor/appointments' : '/patient/appointments'} backLabel="Back to appointments">
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
          <p>{loadError || 'This visit was not found.'}</p>
          <Button variant="outline" className="rounded-full" onClick={() => void load()}>Retry</Button>
        </div>
      </PatientShell>
    );
  }

  const isVideo = appt.type === 'video' || appt.type === 'telemedicine';
  const canJoin = ['confirmed', 'in_progress'].includes(appt.status || '');

  return (
    <PatientShell
      title="Waiting room"
      subtitle={`Visit ${appt.id} · ${new Date(appt.appointment_time).toLocaleString()} · ${isDoctor ? (appt.patient_name || 'Demo Patient') : (appt.doctor_name || 'Doctor')}`}
      backTo={isDoctor ? '/doctor/appointments' : '/patient/appointments'}
      backLabel="Back to appointments"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Simulated consultation for this visit. Camera and microphone are used only on this device to preview yourself. No real video connection is made. Not for emergencies.</p>
      </div>

      {!isVideo && !isDoctor && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>This visit is marked as in person. The simulated consultation is still available so you can try the demo flow.</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Get ready for your visit</h2>
            <p className="text-slate-600 dark:text-slate-300 mt-1 text-sm">Check your camera and microphone, then join the simulated room. Visit: <span className="font-semibold">{appt.id}</span> · {appt.reason || 'Consultation'}.</p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 capitalize">Status: {(appt.status || 'pending').replace('_', ' ')}</span>
            <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300">{isVideo ? 'Video visit (simulated)' : 'In-person visit'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${status === 'ready' && cameraOn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500 dark:bg-white/10'}`}>
                {status === 'requesting' ? <Loader2 className="w-5 h-5 animate-spin" /> : status === 'ready' && cameraOn ? <Camera className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </div>
              <div className="min-w-0"><div className="text-sm font-semibold text-slate-900 dark:text-white">Camera</div><div className="text-xs text-slate-500 dark:text-slate-400">{status === 'ready' ? (cameraOn ? 'Camera preview is on' : 'Camera is off') : status === 'denied' ? 'Blocked' : status === 'no-device' ? 'Not found' : 'Not tested yet'}</div></div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${status === 'ready' && micOn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500 dark:bg-white/10'}`}>
                {status === 'requesting' ? <Loader2 className="w-5 h-5 animate-spin" /> : status === 'ready' && micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </div>
              <div className="min-w-0"><div className="text-sm font-semibold text-slate-900 dark:text-white">Microphone</div><div className="text-xs text-slate-500 dark:text-slate-400">{status === 'ready' ? (micOn ? 'Microphone is on' : 'Microphone is off') : status === 'denied' ? 'Blocked' : status === 'no-device' ? 'Not found' : 'Not tested yet'}</div></div>
            </div>
          </div>

          {(status === 'denied' || status === 'no-device') && (
            <div role="alert" className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">{errorText}</p>
                <p className="mt-0.5">{status === 'denied' ? 'Allow camera and microphone in your browser settings, then retry. You can still continue without a preview.' : 'Connect a camera or microphone and retry. You can still continue without a preview.'}</p>
              </div>
            </div>
          )}

          {!isDoctor && (
            <div>
              <label htmlFor="intake" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">What would you like to discuss? <span className="text-slate-400 font-normal">(optional, sample text)</span></label>
              <textarea id="intake" value={intake} onChange={(e) => setIntake(e.target.value)} rows={3}
                placeholder="Example: I would like to review my blood pressure readings."
                className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 p-3 text-sm text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-blue-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Saved for this visit only, in this browser. The demo doctor view can read it in the room.</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={join} disabled={!canJoin} size="lg" className="rounded-full px-8 h-12 text-base bg-blue-600 hover:bg-blue-700 text-white">
              {appt.status === 'in_progress' ? 'Return to consultation' : 'Join simulated consultation'}
            </Button>
            <Button onClick={() => void requestAccess()} variant="outline" size="lg" disabled={status === 'requesting'} className="rounded-full px-6 h-12 text-base">
              {status === 'requesting' ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Checking...</> : status === 'ready' ? 'Test again' : status === 'denied' || status === 'no-device' ? 'Retry access' : 'Test camera & mic'}
            </Button>
          </div>
          {!canJoin && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {isDoctor ? 'Confirm the visit request first in My Schedule. Then you can start the consultation.' : 'This visit must be confirmed by the doctor before you can join.'}
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            {[{ icon: Sun, label: 'Good light' }, { icon: Headphones, label: 'Use headphones' }, { icon: Wifi, label: 'Stable internet' }].map((t) => (
              <div key={t.label} className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center">
                <t.icon className="w-4 h-4 text-blue-500" /><span className="text-[11px] text-slate-500 dark:text-slate-400">{t.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-3 shadow-xl">
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950">
            {status === 'ready' ? (
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <div className="w-20 h-20 rounded-full bg-blue-500/15 border border-blue-400/20 flex items-center justify-center mb-4">
                  {status === 'requesting' ? <Loader2 className="w-8 h-8 text-blue-300 animate-spin" /> : status === 'denied' || status === 'no-device' ? <VideoOff className="w-8 h-8 text-rose-300" /> : <Stethoscope className="w-8 h-8 text-blue-300" />}
                </div>
                <p className="font-semibold text-white">{status === 'requesting' ? 'Checking your devices...' : status === 'denied' || status === 'no-device' ? 'Camera preview is off' : 'Your camera preview'}</p>
                <p className="text-sm text-slate-400 mt-1 max-w-xs">{status === 'denied' || status === 'no-device' ? 'You can still join the simulated room without a preview.' : 'Click "Test camera & mic" to see yourself before you join.'}</p>
              </div>
            )}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur bg-black/50 text-white/80"><Camera className="w-3.5 h-3.5" /> Preview</span>
              {status === 'ready' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur bg-black/50 text-white/80"><Volume2 className="w-3.5 h-3.5" /> Mic {Math.round(volume * 100)}%</span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between px-2 pt-3 pb-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-blue-400" /> Local preview only</span>
            <span>Simulated room · visit {appt.id}</span>
          </div>
        </div>
      </div>
    </PatientShell>
  );
};

export default WaitingRoom;
