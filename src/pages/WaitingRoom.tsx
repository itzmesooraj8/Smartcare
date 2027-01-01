import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera, Mic, MicOff, VideoOff, ArrowLeft, ShieldCheck, Wifi,
  Sun, Headphones, Volume2, CheckCircle2, AlertCircle, Loader2, Stethoscope,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const WaitingRoom: React.FC = () => {
  const navigate = useNavigate();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<'idle' | 'requesting' | 'ready' | 'denied'>('idle');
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

  const setupStream = (s: MediaStream) => {
    streamRef.current = s;
    setStream(s);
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
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setupStream(s);
      setStatus('ready');
    } catch {
      setStatus('denied');
    }
  };

  const join = () => {
    try { sessionStorage.setItem('intake_transcript', intake.trim()); } catch { /* ignore */ }
    navigate('/patient/video-call');
  };

  const cameraOn = !!stream?.getVideoTracks().some((t) => t.enabled);
  const micOn = !!stream?.getAudioTracks().some((t) => t.enabled);

  const DeviceRow = ({ ok, pending, icon: Icon, offIcon: Off, label, detail }: any) => (
    <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-500/15 text-emerald-400' : pending ? 'bg-white/10 text-slate-300' : 'bg-rose-500/15 text-rose-400'}`}>
        {pending ? <Loader2 className="w-5 h-5 animate-spin" /> : ok ? <Icon className="w-5 h-5" /> : <Off className="w-5 h-5" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-white">{label}</div>
        <div className="text-xs text-slate-400 truncate">{detail}</div>
      </div>
      {ok && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white relative overflow-hidden">
      {/* glow background */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-indigo-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-teal-500/20 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-6 lg:py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Secure telehealth room
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-start">
          {/* Left */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 border border-indigo-400/20 rounded-full px-3 py-1 mb-4">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" /> Waiting room
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">Get ready for your visit</h1>
            <p className="text-slate-300 mt-3 text-base leading-relaxed">
              Check your camera and microphone first. When you are ready, join the room. Your doctor will talk with you on video.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
              <DeviceRow
                ok={status === 'ready' && cameraOn}
                pending={status === 'requesting'}
                icon={Camera}
                offIcon={VideoOff}
                label="Camera"
                detail={status === 'ready' ? (cameraOn ? 'Camera is on' : 'Camera is off') : status === 'denied' ? 'Access blocked' : 'Not tested yet'}
              />
              <DeviceRow
                ok={status === 'ready' && micOn}
                pending={status === 'requesting'}
                icon={Mic}
                offIcon={MicOff}
                label="Microphone"
                detail={status === 'ready' ? (micOn ? 'Microphone is on' : 'Microphone is off') : status === 'denied' ? 'Access blocked' : 'Not tested yet'}
              />
            </div>

            {status === 'denied' && (
              <div className="mt-3 flex items-start gap-3 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/20 text-sm text-rose-100">
                <AlertCircle className="w-4 h-4 text-rose-300 mt-0.5 shrink-0" />
                <p>Camera and microphone access is blocked. Allow access in your browser, then try again. You can still join without preview.</p>
              </div>
            )}

            <div className="mt-6">
              <label htmlFor="intake" className="block text-sm font-medium text-slate-200 mb-2">
                What would you like to discuss? <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <Textarea
                id="intake"
                value={intake}
                onChange={(e) => setIntake(e.target.value)}
                rows={3}
                placeholder="Example: I have had a headache for three days and my blood pressure is high."
                className="rounded-2xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 resize-none focus-visible:ring-indigo-500"
              />
              <p className="text-xs text-slate-500 mt-2">Your doctor sees this note before the call starts.</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Button
                onClick={join}
                size="lg"
                className="rounded-full px-8 h-12 text-base bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 shadow-lg shadow-indigo-500/25 border-none flex-1 sm:flex-none"
              >
                Join consultation
              </Button>
              <Button
                onClick={requestAccess}
                variant="outline"
                size="lg"
                disabled={status === 'requesting'}
                className="rounded-full px-6 h-12 text-base bg-white/5 border-white/15 text-white hover:bg-white/10 hover:text-white"
              >
                {status === 'requesting' ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Checking...</> : status === 'ready' ? 'Test again' : status === 'denied' ? 'Retry access' : 'Test camera & mic'}
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-8">
              {[
                { icon: Sun, label: 'Good light' },
                { icon: Headphones, label: 'Use headphones' },
                { icon: Wifi, label: 'Stable internet' },
              ].map((t) => (
                <div key={t.label} className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white/[0.03] border border-white/5 text-center">
                  <t.icon className="w-4 h-4 text-indigo-300" />
                  <span className="text-[11px] text-slate-400">{t.label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: preview */}
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.08 }} className="lg:sticky lg:top-10">
            <div className="rounded-3xl bg-white/5 border border-white/10 p-3 backdrop-blur-xl shadow-2xl">
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900">
                {status === 'ready' && stream ? (
                  <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                    <div className="w-20 h-20 rounded-full bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center mb-4">
                      {status === 'requesting' ? <Loader2 className="w-8 h-8 text-indigo-300 animate-spin" /> : status === 'denied' ? <VideoOff className="w-8 h-8 text-rose-300" /> : <Stethoscope className="w-8 h-8 text-indigo-300" />}
                    </div>
                    <p className="font-semibold text-white">
                      {status === 'requesting' ? 'Checking your devices...' : status === 'denied' ? 'Camera preview is off' : 'Your camera preview'}
                    </p>
                    <p className="text-sm text-slate-400 mt-1 max-w-xs">
                      {status === 'denied'
                        ? 'Allow camera and microphone in your browser to see yourself here.'
                        : 'Click "Test camera & mic" to see yourself before you join.'}
                    </p>
                    {status !== 'ready' && (
                      <button
                        type="button"
                        onClick={requestAccess}
                        disabled={status === 'requesting'}
                        className="mt-4 px-5 py-2 rounded-full bg-white text-slate-900 text-sm font-semibold hover:bg-slate-100 transition-colors"
                      >
                        {status === 'denied' ? 'Allow access' : 'Start preview'}
                      </button>
                    )}
                  </div>
                )}

                {/* status pills */}
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur ${status === 'ready' && cameraOn ? 'bg-emerald-500/80 text-white' : 'bg-black/50 text-white/80'}`}>
                    {status === 'ready' && cameraOn ? <Camera className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />} Camera
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur ${status === 'ready' && micOn ? 'bg-emerald-500/80 text-white' : 'bg-black/50 text-white/80'}`}>
                    {status === 'ready' && micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />} Mic
                  </span>
                </div>

                {/* mic level */}
                {status === 'ready' && (
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-3 px-3 py-2 rounded-full bg-black/50 backdrop-blur w-fit">
                    <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="flex items-end gap-1 h-4" aria-hidden>
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div
                          key={i}
                          className="w-1 rounded-full bg-emerald-400 transition-all duration-100"
                          style={{ height: Math.max(3, Math.min(16, Math.round(volume * 60 * (0.5 + i * 0.08)))) }}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-white/90">Mic level</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-2 pt-3 pb-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Doctor is not in the room yet</span>
                <span>You can join now</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default WaitingRoom;
