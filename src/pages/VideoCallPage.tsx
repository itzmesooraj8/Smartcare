import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';

import { Video, VideoOff, Mic, MicOff, PhoneOff, Camera, MessageCircle, Paperclip, FileText, X, ArrowUpRight, ArrowLeft, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import apiFetch from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

// Helper: build websocket base from env or fallback to current origin
function getWebsocketBase() {
  const envUrl = (import.meta as any).env?.VITE_API_URL;
  try {
    if (envUrl) {
      const u = new URL(envUrl);
      const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${u.host}`;
    }
  } catch (e) {
    // ignore
  }
  // fallback to current origin
  const loc = window.location;
  const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${loc.host}`;
}

const wsBase = getWebsocketBase();

const VideoCallPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingCandidatesRef = useRef<Array<any>>([]);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const iceConfigRef = useRef<RTCIceServer[] | null>(null);
  const heartbeatRef = useRef<number | null>(null);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<MediaStream[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'connected' | 'ended'>('idle');
  const [connectionQuality, setConnectionQuality] = useState<'Excellent' | 'Good' | 'Fair' | 'Poor'>('Excellent');
  const [isReconnecting, setIsReconnecting] = useState(false);

  // NEW: pre-call joined flag (user must click Join Consultation)
  const [isJoined, setIsJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);

  const [role] = useState<'doctor' | 'patient'>(() => (user?.role === 'doctor' ? 'doctor' : 'patient'));

  // screen sharing
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);

  // chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string; ts: number }>>([]);
  const [chatInput, setChatInput] = useState('');

  const [notesOpen, setNotesOpen] = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesContent, setNotesContent] = useState<any>(null);

  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');

  // File sharing state
  const [isUploading, setIsUploading] = useState(false);
  const [sharedFile, setSharedFile] = useState<{ url: string; name: string } | null>(null);

  const peerId = useRef<string>((() => {
    try {
      if (typeof crypto !== 'undefined' && (crypto as any).randomUUID) return (crypto as any).randomUUID();
      return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    } catch (e) {
      return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    }
  })()).current;

  // Acquire local preview immediately for pre-call setup
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cameraFacing, width: 1280, height: 720 }, audio: true });
        if (!mounted) return;
        setLocalStream(s);
        localStreamRef.current = s;
        setIsCameraActive(Boolean(s.getVideoTracks().length && s.getVideoTracks()[0].enabled));
        setIsMicActive(Boolean(s.getAudioTracks().length && s.getAudioTracks()[0].enabled));
        if (localVideoRef.current) localVideoRef.current.srcObject = s;
      } catch (err) {
        console.warn('Media access denied or not available', err);
        toast.error('Camera access denied. Please check permissions.');
      }
    };
    init();

    // fetch ICE config (best-effort). Prefer credentials endpoint with TURN support, fallback to legacy ice-servers route
    (async () => {
      try {
        let cfg = null;
        try {
          cfg = await apiFetch({ url: '/api/v1/tele/credentials', auth: false as any });
        } catch (err) {
          // try legacy route
          cfg = await apiFetch({ url: '/api/v1/tele/config/ice-servers', auth: false as any });
        }
        if (cfg && cfg.iceServers) iceConfigRef.current = cfg.iceServers;
      } catch (e) {
        console.warn('Could not load ICE servers', e);
      }
    })();

    return () => { mounted = false; };
  }, []);

  // Watch local stream tracks to update indicators
  useEffect(() => {
    if (!localStream) return;
    const onChange = () => {
      setIsCameraActive(Boolean(localStream.getVideoTracks().length && localStream.getVideoTracks()[0].enabled));
      setIsMicActive(Boolean(localStream.getAudioTracks().length && localStream.getAudioTracks()[0].enabled));
    };
    const t = setInterval(onChange, 300);
    return () => clearInterval(t);
  }, [localStream]);

  // Device change handling
  useEffect(() => {
    const handler = () => { /* device change */ };
    navigator.mediaDevices.addEventListener('devicechange', handler);
    return () => navigator.mediaDevices.removeEventListener('devicechange', handler);
  }, []);

  // Build ws url for a room/peer
  const buildWsUrl = (room: string, peer: string) => `${wsBase}/ws/${encodeURIComponent(room)}/${encodeURIComponent(peer)}`;

  const roomId = useRef<string>((() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const r = params.get('room');
      if (r) return r;
      if (typeof crypto !== 'undefined' && (crypto as any).randomUUID) return (crypto as any).randomUUID();
      return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    } catch (e) {
      return 'global';
    }
  })()).current;

  // WebSocket connect/disconnect
  const connectWebSocket = useCallback(() => {
    if (wsRef.current) return;
    const wsUrl = buildWsUrl(roomId, peerId);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      // websocket opened
      try {
        ws.send(JSON.stringify({ type: 'announce', role, peerId, name: (user as any)?.full_name || user?.email }));
      } catch (e) { }

      // start heartbeat every 30s
      try {
        if (heartbeatRef.current) clearInterval(heartbeatRef.current);
        heartbeatRef.current = window.setInterval(() => {
          try { ws.send(JSON.stringify({ type: 'ping' })); } catch (e) { }
        }, 30000);
      } catch (e) { console.warn('heartbeat setup failed', e); }
    };

    ws.onmessage = async (ev: any) => {
      try {
        const msg = JSON.parse(ev.data);
        const type = msg?.type;
        const from = msg?.from;
        const payload = msg?.payload ?? msg?.data ?? null;
        // handle file-share
        if (type === 'file-share') {
          try {
            const fileUrl = msg.fileUrl || msg.fileURL || payload?.fileUrl;
            const fileName = msg.fileName || payload?.fileName || 'file';
            if (fileUrl) {
              setSharedFile({ url: fileUrl, name: fileName });
              toast.success(`File received: ${fileName}`);
            }
          } catch (e) { console.warn('file-share handling failed', e); }
          return;
        }
        // handle chat
        if (type === 'chat') {
          setChatMessages(prev => [...prev, { sender: msg.sender || 'Peer', text: msg.text || '', ts: Date.now() }]);
          return;
        }

        if (type === 'join_request') {
          if (role === 'doctor') {
            setIncomingRequests(prev => [...prev.filter(r => r.peerId !== from), { peerId: from, name: msg?.name, intake: msg?.intake }]);
            toast(`${msg?.name || 'Patient'} is knocking`, { duration: 4000 });
          }
          return;
        }

        if (type === 'connection_granted') {
          if (role === 'patient') {
            setIsWaiting(false);
            setJoining(true);
            try { await startCall(); } catch (e) { console.warn(e); }
          }
          return;
        }

        if (type === 'connection_rejected') {
          if (role === 'patient') {
            setIsWaiting(false);
            setJoining(false);
            toast.error('Doctor denied the request');
            try { wsRef.current?.close(); } catch (e) { }
          }
          return;
        }

        if (type === 'candidate') {
          const cand = payload;
          const pc = pcRef.current;
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            try { await pc.addIceCandidate(cand); } catch (e) { console.warn('addIceCandidate failed', e); }
          } else {
            pendingCandidatesRef.current.push(cand);
          }
          return;
        }

        if (type === 'offer') {
          await createPeerConnection();
          const pc = pcRef.current;
          try { await pc.setRemoteDescription(payload); } catch (e) { console.warn('setRemoteDescription (offer) failed', e); return; }
          try {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            wsRef.current?.send(JSON.stringify({ type: 'answer', to: from, payload: pc.localDescription }));
            while (pendingCandidatesRef.current.length) {
              const c = pendingCandidatesRef.current.shift();
              try { await pc.addIceCandidate(c); } catch (e) { console.warn('flushing candidate failed', e); }
            }
          } catch (e) { console.warn('Failed creating/sending answer', e); }
          return;
        }

        if (type === 'answer') {
          const pc = pcRef.current;
          if (!pc) return;
          try {
            await pc.setRemoteDescription(payload);
            while (pendingCandidatesRef.current.length) {
              const c = pendingCandidatesRef.current.shift();
              try { await pc.addIceCandidate(c); } catch (e) { console.warn('flushing candidate failed', e); }
            }
          } catch (e) { console.warn('setRemoteDescription (answer) failed', e); }
          return;
        }

        if (type === 'peer-joined') { /* peer joined */ }
        if (type === 'peer-left') { /* peer left */ }
      } catch (e) { console.warn('Failed handling incoming signal', e); }
    };

    ws.onclose = () => {
      // websocket closed
      if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; }
    };

    ws.onerror = (e) => { console.warn('[WS] error', e); };

    return ws;
  }, [roomId, peerId, role, user]);

  const disconnectWebSocket = useCallback(() => {
    try { if (heartbeatRef.current) { clearInterval(heartbeatRef.current); heartbeatRef.current = null; } } catch (e) { }
    try { wsRef.current?.close(); } catch (e) { }
    wsRef.current = null;
    pendingCandidatesRef.current = [];
  }, []);

  // Attach remote stream to element
  useEffect(() => { if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream; remoteStreamRef.current = remoteStream; }, [remoteStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try { localStreamRef.current?.getTracks().forEach(t => t.stop()); } catch (e) { }
      try { remoteStreamRef.current?.getTracks().forEach(t => t.stop()); } catch (e) { }
      try { pcRef.current?.close(); } catch (e) { }
      try { disconnectWebSocket(); } catch (e) { }
      localStreamRef.current = null; remoteStreamRef.current = null;
    };
  }, [disconnectWebSocket]);

  // Toggle mute/video for preview and during call
  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      try { localStream?.getAudioTracks().forEach(t => (t.enabled = !next)); setIsMicActive(!next); } catch (e) { console.warn(e); }
      return next;
    });
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    setIsVideoEnabled(v => {
      const next = !v;
      try { localStream?.getVideoTracks().forEach(t => (t.enabled = next)); setIsCameraActive(next); } catch (e) { console.warn(e); }
      return next;
    });
  }, [localStream]);

  const endCall = useCallback(() => {
    setCallStatus('ended');
    try { localStream?.getTracks().forEach(t => t.stop()); } catch (e) { }
    try { remoteStream?.getTracks().forEach(t => t.stop()); } catch (e) { }
    try { pcRef.current?.close(); } catch (e) { }
    try { disconnectWebSocket(); } catch (e) { }
    pcRef.current = null;
    setIsJoined(false);
    setJoining(false);
    toast.success('Call ended');
    navigate(role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard');
  }, [disconnectWebSocket, localStream, remoteStream, navigate, role]);

  // Create peer connection
  const createPeerConnection = useCallback(async () => {
    if (pcRef.current) return pcRef.current;
    const servers = {
      iceServers: iceConfigRef.current || [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ]
    };
    const pc = new RTCPeerConnection(servers as any);
    pcRef.current = pc;

    // Add local tracks
    try {
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) pc.addTrack(track, localStreamRef.current);
      }
    } catch (e) { console.warn('Failed to add local tracks', e); }

    const remote = new MediaStream();
    setRemoteStream(remote);

    pc.ontrack = (ev: any) => {
      try {
        const s = ev.streams?.[0] || new MediaStream([ev.track]);
        if (s) {
          setRemoteStreams(prev => {
            if (!s.id) return prev;
            const exists = prev.find(r => r.id === s.id);
            if (exists) return prev;
            return [...prev, s];
          });
        }
      } catch (e) {
        if (ev.track) {
          const s = new MediaStream([ev.track]);
          setRemoteStreams(prev => {
            if (!s.id) return prev;
            const exists = prev.find(r => r.id === s.id);
            if (exists) return prev;
            return [...prev, s];
          });
        }
      }
    };

    pc.onicecandidate = (ev: any) => {
      if (ev.candidate) {
        try { wsRef.current?.send(JSON.stringify({ type: 'candidate', payload: ev.candidate })); } catch (e) { console.warn('Failed to send candidate', e); }
      }
    };

    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'connected') { setCallStatus('connected'); setIsReconnecting(false); }
      if (s === 'connected') { setIsJoined(true); setJoining(false); }
      if (s === 'disconnected' || s === 'failed') { setIsReconnecting(true); setJoining(false); setIsJoined(false); }
    };

    return pc;
  }, []);

  // Start a call as caller (create offer)
  const startCall = useCallback(async () => {
    if (!localStreamRef.current) { setJoining(false); toast.error('No local media available'); return; }
    await createPeerConnection();
    const pc = pcRef.current;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      try { wsRef.current?.send(JSON.stringify({ type: 'offer', payload: pc.localDescription })); } catch (e) { console.warn('Failed to send offer', e); }
    } catch (e) { console.warn('Failed to create offer', e); setJoining(false); toast.error('Failed to create offer'); }
  }, [createPeerConnection]);

  // Patient flow: request to join
  const requestJoin = useCallback(async () => {
    try {
      const intake = sessionStorage.getItem('intake_transcript') || undefined;
      wsRef.current?.send(JSON.stringify({ type: 'join_request', from: peerId, name: (user as any)?.full_name || user?.email, intake }));
      setIsWaiting(true);
      setJoining(true);
    } catch (e) { toast.error('Failed to send join request'); }
  }, [peerId, user]);

  // Join button handler: mark isJoined and open socket + begin flow
  const handleJoin = useCallback(async () => {
    setIsJoined(true);
    setJoining(true);
    connectWebSocket();
    if (role === 'patient') {
      setTimeout(() => { try { const intake = sessionStorage.getItem('intake_transcript') || undefined; wsRef.current?.send(JSON.stringify({ type: 'join_request', from: peerId, name: (user as any)?.full_name || user?.email, intake })); setIsWaiting(true); } catch (e) { console.warn(e); } }, 500);
    } else {
      setTimeout(async () => { try { setJoining(true); await startCall(); } catch (e) { console.warn(e); } }, 600);
    }
  }, [connectWebSocket, peerId, role, startCall, user]);

  // Flip camera
  const flipCamera = async () => {
    const next = cameraFacing === 'user' ? 'environment' : 'user';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: next, width: 1280, height: 720 }, audio: true });
      try { localStreamRef.current?.getTracks().forEach(t => t.stop()); } catch (e) { }
      setLocalStream(s); localStreamRef.current = s; if (localVideoRef.current) localVideoRef.current.srcObject = s;
      const pc = pcRef.current;
      if (pc) {
        const senders = pc.getSenders();
        const audioTrack = s.getAudioTracks()[0];
        const videoTrack = s.getVideoTracks()[0];
        for (const sender of senders) {
          try {
            if (sender.track?.kind === 'video' && videoTrack) await sender.replaceTrack(videoTrack);
            if (sender.track?.kind === 'audio' && audioTrack) await sender.replaceTrack(audioTrack);
          } catch (e) { console.warn('replaceTrack failed', e); }
        }
      }
      setCameraFacing(next);
    } catch (e) { console.warn('flipCamera failed', e); toast.error('Unable to access alternate camera'); }
  };

  // Screen sharing logic
  const startScreenShare = async () => {
    if (isScreenSharing) return stopScreenShare();
    try {
      const displayStream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      screenTrackRef.current = screenTrack;
      setIsScreenSharing(true);

      // replace sender track in pc
      const pc = pcRef.current;
      if (pc && screenTrack) {
        const senders = pc.getSenders();
        for (const sender of senders) {
          if (sender.track?.kind === 'video') {
            try { await sender.replaceTrack(screenTrack); } catch (e) { console.warn('replaceTrack for screen failed', e); }
          }
        }
      }

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (e) {
      console.warn('Screen share failed', e);
      toast.error('Unable to start screen sharing');
    }
  };

  const stopScreenShare = async () => {
    try {
      const pc = pcRef.current;
      const videoTrack = localStreamRef.current?.getVideoTracks()[0];
      if (pc && videoTrack) {
        const senders = pc.getSenders();
        for (const sender of senders) {
          if (sender.track?.kind === 'video') {
            try { await sender.replaceTrack(videoTrack); } catch (e) { console.warn('replaceTrack revert failed', e); }
          }
        }
      }
      if (screenTrackRef.current) {
        try { screenTrackRef.current.stop(); } catch (e) { }
        screenTrackRef.current = null;
      }
    } catch (e) { console.warn(e); }
    setIsScreenSharing(false);
  };

  // Chat send
  const sendChat = () => {
    if (!chatInput?.trim()) return;
    const msg = { type: 'chat', text: chatInput.trim(), sender: (user as any)?.full_name || user?.email };
    try { wsRef.current?.send(JSON.stringify(msg)); } catch (e) { console.warn('Failed to send chat', e); }
    setChatMessages(prev => [...prev, { sender: msg.sender, text: msg.text, ts: Date.now() }]);
    setChatInput('');
  };

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const userId = (user as any)?.id || (user as any)?.sub || (user as any)?.email || 'anonymous';
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${userId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('chat-files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Ask backend to sign the URL so the action is audited
      const res = await apiFetch({
        url: '/files/sign-url',
        method: 'POST',
        data: { file_path: filePath, bucket: 'chat-files' },
        auth: true as any,
      });
      // Expect canonical backend response shape: { data: { signedURL: '...' }, error: null }
      const r = res as any;
      const signedUrl = r?.data?.signedURL || r?.data?.signed_url || r?.data?.signedUrl || r?.signedUrl || r?.signedURL || r?.signed_url;
      if (!signedUrl) throw new Error('Failed to obtain signed URL');

      if (wsRef.current && signedUrl) {
        wsRef.current.send(JSON.stringify({
          type: 'file-share',
          fileUrl: signedUrl,
          fileName: file.name,
        }));
        setSharedFile({ url: signedUrl, name: file.name });
        toast.success('File Sent');
      }
    } catch (err) {
      console.error(err);
      toast.error('Upload Failed');
    } finally {
      setIsUploading(false);
      // clear input value to allow re-uploading same file
      try { (e.target as HTMLInputElement).value = ''; } catch (e) { }
    }
  };

  // copy invite
  function copyInvite(event: React.MouseEvent<HTMLButtonElement>): void {
    event.preventDefault();
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomId)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => toast.success('Room link copied!')).catch(() => { navigator.clipboard.writeText(url); toast.success('Room link copied!'); });
    } else { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast.success('Room link copied!'); }
  }

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.key === 'm' || e.key === 'M') toggleMute();
      if (e.key === 'v' || e.key === 'V') toggleVideo();
      if (e.code === 'Space') { e.preventDefault(); toggleMute(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute, toggleVideo]);

  // Incoming requests state (doctor)
  const [incomingRequests, setIncomingRequests] = useState<Array<{ peerId: string; name?: string; intake?: string }>>([]);

  // Attach remote stream when available
  useEffect(() => { if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream; remoteStreamRef.current = remoteStream; }, [remoteStream]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="relative h-screen flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="absolute top-4 left-4 z-50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Leave room"
            className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 border border-white/10 backdrop-blur flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 bg-black/50 border border-white/10 backdrop-blur px-3.5 py-2 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-sm font-medium">Consultation room</span>
            <span className="hidden sm:inline text-xs font-mono text-slate-300 bg-white/10 rounded-full px-2 py-0.5 truncate max-w-[10rem]">{roomId}</span>
            <button onClick={copyInvite} title="Copy invite link" className="ml-1 text-xs font-semibold px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors">Copy link</button>
          </div>
        </div>

        <div className="absolute top-4 right-4 z-40 hidden md:flex items-center gap-2">
          <div className={`px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur ${connectionQuality === 'Excellent' ? 'bg-emerald-600/90' : connectionQuality === 'Good' ? 'bg-lime-600/90' : connectionQuality === 'Fair' ? 'bg-orange-500/90' : 'bg-red-600/90'}`}>{connectionQuality}</div>
        </div>

        {/* Main area */}
        <div className="flex-1 relative p-4">
          {/* Render one or many remote video streams. Use a responsive grid for multi-party calls. */}
          {remoteStreams.length > 1 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 w-full h-full">
              {remoteStreams.map((s, idx) => (
                <video
                  key={s.id || idx}
                  autoPlay
                  playsInline
                  className="w-full h-56 md:h-80 object-cover rounded-xl bg-black"
                  ref={(el) => { if (el) el.srcObject = s; }}
                />
              ))}
            </div>
          ) : (
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover rounded-xl bg-black" />
          )}

          {/* Waiting overlay */}
          {isWaiting && (
            <div className="absolute inset-0 flex items-center justify-center backdrop-blur-md bg-slate-950/80 z-40 p-4">
              <div className="text-center max-w-md p-8 bg-white/5 border border-white/10 rounded-3xl">
                <div className="w-14 h-14 mx-auto mb-4 rounded-full border-4 border-white/15 border-t-indigo-400 animate-spin" />
                <div className="text-xl font-semibold mb-2">Waiting for the doctor</div>
                <div className="text-sm text-slate-300 leading-relaxed">You are in the queue. The doctor will admit you as soon as possible. Keep this page open.</div>
              </div>
            </div>
          )}

          {/* Shared file preview (polished) */}
          {sharedFile && (
            <div className="absolute top-4 right-4 bg-white p-4 rounded-xl shadow-2xl border border-indigo-100 z-50 max-w-sm animate-in slide-in-from-right-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm truncate w-48">{sharedFile.name}</h4>
                  <p className="text-xs text-indigo-500 font-medium">Shared by Doctor</p>
                </div>
                <button onClick={() => setSharedFile(null)} className="text-gray-400 hover:text-red-500">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Image Preview */}
              {sharedFile.name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                <img src={sharedFile.url} alt="Shared" className="w-full h-32 object-cover rounded-md mb-3 border" />
              ) : (
                <div className="w-full h-24 bg-gray-50 rounded-md flex items-center justify-center mb-3 border border-dashed">
                  <FileText className="h-8 w-8 text-gray-300" />
                </div>
              )}

              <a
                href={sharedFile.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors font-semibold"
              >
                Open Document <ArrowUpRight className="ml-2 h-4 w-4" />
              </a>
            </div>
          )}

          {/* Doctor: incoming knocks list */}
          {role === 'doctor' && incomingRequests.length > 0 && (
            <div className="absolute top-20 right-4 z-50 w-80 max-w-[calc(100%-2rem)] p-2 space-y-2">
              {incomingRequests.map(req => (
                <div key={req.peerId} className="bg-slate-900/95 border border-white/10 p-4 rounded-2xl shadow-xl backdrop-blur">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{req.name || 'Patient'}</div>
                      <div className="text-xs text-gray-300">Wants to join</div>
                      {req.intake && (
                        <div className="mt-2 text-xs text-gray-200 bg-black/10 p-2 rounded">{String(req.intake).slice(0, 160)}{String(req.intake).length > 160 ? '...' : ''}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => { try { wsRef.current?.send(JSON.stringify({ type: 'approve_join', target: req.peerId, from: peerId })); } catch (e) { } setIncomingRequests(prev => prev.filter(p => p.peerId !== req.peerId)); }} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-full text-sm font-semibold transition-colors">Accept</button>
                      <button onClick={() => { try { wsRef.current?.send(JSON.stringify({ type: 'reject_join', target: req.peerId, from: peerId })); } catch (e) { } setIncomingRequests(prev => prev.filter(p => p.peerId !== req.peerId)); }} className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 rounded-full text-sm font-semibold transition-colors">Deny</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Reconnecting overlay */}
          {isReconnecting && (
            <div className="absolute inset-0 flex items-center justify-center backdrop-blur-sm bg-black/60 z-30">
              <div className="text-center">
                <div className="text-2xl font-semibold">Reconnecting...</div>
                <div className="text-sm text-gray-300 mt-2">We're trying to restore the connection.</div>
              </div>
            </div>
          )}

          {/* Self view */}
          {isJoined && (
            <div className="absolute bottom-24 md:bottom-28 right-4 md:right-6 w-32 md:w-44 h-24 md:h-32 rounded-2xl overflow-hidden z-30 shadow-2xl ring-1 ring-white/15">
              <div className={`relative w-full h-full bg-slate-800 overflow-hidden ${!isVideoEnabled ? 'opacity-70' : ''}`}>
                <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
                {!isVideoEnabled && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                    <Camera className="w-6 h-6 text-white/80" />
                  </div>
                )}
                <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-black/50 rounded-full px-2 py-0.5">You</span>
              </div>
            </div>
          )}

          {/* Remote placeholder when nobody has joined yet */}
          {!remoteStream && !remoteStreams.length && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
              <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                <Video className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-lg font-semibold">{isJoined ? 'Waiting for the other person' : 'Your video visit'}</p>
              <p className="text-sm text-slate-400 mt-1 max-w-sm">
                {isJoined ? 'The video will appear here when the other person joins this room.' : 'Check your camera and microphone, then join the consultation.'}
              </p>
            </div>
          )}

          {/* Pre-call setup overlay when not joined */}
          {!isJoined && (
            <div className="absolute inset-0 flex items-center justify-center z-40 bg-slate-950/70 backdrop-blur-sm p-4">
              <div className="bg-slate-900/95 border border-white/10 p-6 sm:p-7 rounded-3xl max-w-lg w-full text-center shadow-2xl">
                <h2 className="text-xl font-semibold">Ready to join?</h2>
                <p className="text-sm text-slate-400 mt-1 mb-5">Check your camera and sound before you enter the room.</p>
                <div className="mb-5">
                  <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden ring-1 ring-white/10 relative">
                    <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
                    {!isVideoEnabled && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/70"><Camera className="w-8 h-8 text-white/70" /></div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-center gap-3 mb-6">
                  <button onClick={toggleMute} title={isMuted ? 'Unmute' : 'Mute'} className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-rose-600' : 'bg-white/10 hover:bg-white/20'}`}>{isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}</button>
                  <button onClick={toggleVideo} title={isVideoEnabled ? 'Turn camera off' : 'Turn camera on'} className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${!isVideoEnabled ? 'bg-rose-600' : 'bg-white/10 hover:bg-white/20'}`}>{isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}</button>
                  <button onClick={flipCamera} title="Switch camera" className="h-12 px-5 rounded-full bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors">Flip camera</button>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button onClick={handleJoin} className="w-full sm:w-auto px-7 py-3 rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 font-semibold shadow-lg shadow-indigo-500/25 transition-all">Join consultation</button>
                  <button onClick={() => navigate(-1)} className="w-full sm:w-auto px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 font-medium transition-colors">Cancel</button>
                </div>
                <p className="text-[11px] text-slate-500 mt-4">Shortcuts: M mutes the mic, V turns the camera on or off.</p>
              </div>
            </div>
          )}

        </div>

        {/* Control bar */}
        {isJoined && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-[96%] sm:max-w-[92%] px-2">
          <motion.div className="mx-auto bg-slate-900/85 backdrop-blur-xl border border-white/10 px-3 md:px-4 py-2 md:py-3 rounded-3xl md:rounded-full flex flex-wrap items-center gap-2 md:gap-3 shadow-2xl justify-center" initial={{ y: 40 }} animate={{ y: 0 }}>
            <div className="flex flex-wrap items-center gap-2 md:gap-3 justify-center">
              <button aria-label={isMuted ? 'Unmute' : 'Mute'} title={isMuted ? 'Unmute (M)' : 'Mute (M)'} onClick={toggleMute} className={`w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-rose-600 hover:bg-rose-500' : 'bg-white/10 hover:bg-white/20'}`}>
                {isMuted ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
              </button>

              <button aria-label={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'} title={isVideoEnabled ? 'Turn off camera (V)' : 'Turn on camera (V)'} onClick={toggleVideo} className={`w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center transition-colors ${!isVideoEnabled ? 'bg-rose-600 hover:bg-rose-500' : 'bg-white/10 hover:bg-white/20'}`}>
                {isVideoEnabled ? <Video className="w-5 h-5 text-white" /> : <VideoOff className="w-5 h-5 text-white" />}
              </button>

              <button onClick={flipCamera} title="Switch camera" className="hidden sm:inline-flex h-11 px-4 items-center rounded-full bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors">Flip camera</button>

              <button onClick={isScreenSharing ? stopScreenShare : startScreenShare} className={`h-11 px-4 rounded-full text-sm font-medium transition-colors ${isScreenSharing ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20'}`}>{isScreenSharing ? 'Stop sharing' : 'Share screen'}</button>

              <input id="file-upload" type="file" className="hidden" onChange={handleFileUpload} />
              <label htmlFor="file-upload">
                <span title="Share file" className="h-11 px-4 rounded-full bg-white/10 hover:bg-white/20 flex items-center gap-2 text-sm font-medium cursor-pointer transition-colors">
                  {isUploading ? <span className="animate-spin">⌛</span> : <Paperclip className="w-4 h-4" />}
                  <span className="hidden md:inline">Share file</span>
                </span>
              </label>

              <button onClick={() => setChatOpen(c => !c)} title="Chat" className={`h-11 px-4 rounded-full flex items-center gap-2 text-sm font-medium transition-colors ${chatOpen ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20'}`}>
                <MessageCircle className="w-4 h-4" /><span className="hidden md:inline">Chat</span>
              </button>

              <motion.button onClick={endCall} whileHover={{ scale: 1.04 }} className="ml-1 md:ml-2 h-11 md:h-12 px-5 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center gap-2 text-white font-semibold shadow-lg shadow-rose-600/25" aria-label="End call" title="End call">
                <PhoneOff className="w-5 h-5" />
                <span className="text-sm hidden sm:inline">Leave</span>
              </motion.button>
            </div>

              {/* doctor notes */}
              {role === 'doctor' && (
                <>
                  <button onClick={async () => {
                    setNotesLoading(true);
                    try {
                      // Determine patient_id: prefer URL param, then any incoming request peerId
                      const params = new URLSearchParams(window.location.search);
                      const patientIdFromUrl = params.get('patient_id') || params.get('patient') || (incomingRequests?.[0]?.peerId) || null;

                      // Build a transcript: prefer intake stored in sessionStorage, else use recent in-call chat
                      const intake = sessionStorage.getItem('intake_transcript');
                      const chatTranscript = chatMessages.map(m => `${m.sender}: ${m.text}`).join('\n');
                      const transcript = intake || chatTranscript || 'Patient exam transcript...';

                      const res = await apiFetch({
                        path: '/api/v1/tele/generate-notes',
                        method: 'POST',
                        body: JSON.stringify({ transcript, patient_id: patientIdFromUrl }),
                        auth: true as any
                      } as any);
                      // apiFetch may return an Axios-like response where the payload is under `data`,
                      // so normalize by checking common locations for the notes payload.
                      const notes = (res as any)?.data?.notes ?? (res as any)?.notes ?? (res as any)?.data ?? res;
                      setNotesContent(notes);
                      setNotesOpen(true);
                    }
                    catch (e: any) { toast.error(String(e?.message || e)); }
                    finally { setNotesLoading(false); }
                  }} className="ml-3 px-3 py-2 rounded-full bg-blue-600 text-white font-semibold">{notesLoading ? 'Generating...' : 'Generate Notes'}</button>

                  <Dialog open={notesOpen} onOpenChange={setNotesOpen}>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Generated Notes</DialogTitle>
                        <DialogDescription>AI-generated SOAP note from the session transcript.</DialogDescription>
                      </DialogHeader>
                      <div className="mt-4 max-h-72 overflow-auto">
                        <pre className="whitespace-pre-wrap text-sm">{JSON.stringify(notesContent, null, 2)}</pre>
                      </div>
                      <DialogFooter className="mt-4">
                        <button onClick={() => setNotesOpen(false)} className="px-3 py-2 bg-gray-700 rounded-md">Close</button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              )}
          </motion.div>
        </div>
        )}

        {/* Chat sidebar */}
        {chatOpen && (
          <div className="absolute right-3 top-20 bottom-24 z-50 w-80 max-w-[calc(100%-1.5rem)] bg-slate-900/95 border border-white/10 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden">
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-2 font-semibold">
                  <MessageCircle className="w-4 h-4 text-indigo-400" /> Messages
                </div>
                <button onClick={() => setChatOpen(false)} aria-label="Close chat" className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-auto p-3 space-y-3">
                {chatMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
                    <MessageCircle className="w-8 h-8 mb-2 text-slate-600" />
                    <p className="text-sm font-medium text-slate-300">No messages yet</p>
                    <p className="text-xs mt-1">Messages sent during the call show up here.</p>
                  </div>
                )}
                {chatMessages.map((m, idx) => {
                  const mine = m.sender === ((user as any)?.full_name || (user as any)?.name || (user as any)?.email);
                  return (
                    <div key={idx} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] px-3.5 py-2 rounded-2xl ${mine ? 'bg-indigo-600 text-white rounded-br-md' : 'bg-white/10 text-slate-100 rounded-bl-md'}`}>
                        <div className="text-[10px] font-semibold opacity-70 mb-0.5">{m.sender}</div>
                        <div className="text-sm whitespace-pre-wrap break-words">{m.text}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-3 border-t border-white/10 flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                  className="flex-1 min-w-0 h-10 px-3.5 bg-white/10 rounded-full text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Write a message..."
                />
                <button onClick={sendChat} aria-label="Send message" className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center shrink-0 transition-colors">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default VideoCallPage;
