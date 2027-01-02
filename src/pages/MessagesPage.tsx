import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Send, Search, Check, CheckCheck, User, MessageSquare } from 'lucide-react';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

type Msg = { id: string; senderRole: 'patient' | 'doctor'; text: string; ts: number; readByPatient?: boolean; readByDoctor?: boolean };
type Thread = {
  patientId: string; doctorId: string; doctorName: string; doctorSpecialty?: string; doctorAvatar?: string;
  patientName: string; patientEmail?: string; messages: Msg[]; unread: number;
};

const timeAgo = (ts: number) => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'Now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const clock = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * One shared chat view for both roles. The conversation lives in one store,
 * keyed by (patientId, doctorId), so patient and doctor see the same messages.
 */
export default function MessagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const isDoctor = user?.role === 'doctor';
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState('');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const keyOf = (t: { patientId: string; doctorId: string }) => `${t.patientId}:${t.doctorId}`;

  const load = useCallback(async () => {
    setError(null);
    try {
      const res: any = await api.get('/messages/threads');
      const list: Thread[] = Array.isArray(res.data?.threads) ? res.data.threads : [];
      setThreads(list);
      return list;
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load conversations.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load().then((list) => {
      const wantedPatient = searchParams.get('patient');
      const wantedDoctor = searchParams.get('doctor');
      const found = list.find((t) => (wantedPatient && isDoctor && t.patientId === wantedPatient) || (wantedDoctor && !isDoctor && t.doctorId === wantedDoctor))
        || list.find((t) => t.messages.length > 0) || list[0];
      if (found) setActiveKey(keyOf(found));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = threads.find((t) => keyOf(t) === activeKey) || null;

  useEffect(() => {
    if (!active || active.unread === 0) return;
    api.post('/messages/read', { patientId: active.patientId, doctorId: active.doctorId }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [activeKey, threads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads
      .map((t) => ({ ...t, title: isDoctor ? t.patientName : t.doctorName, sub: isDoctor ? (t.patientEmail || '') : (t.doctorSpecialty || '') }))
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.sub.toLowerCase().includes(q))
      .sort((a, b) => (b.messages.slice(-1)[0]?.ts || 0) - (a.messages.slice(-1)[0]?.ts || 0));
  }, [threads, search, isDoctor]);

  const send = async () => {
    const text = draft.trim();
    if (!text || !active || sending) return;
    setSending(true);
    try {
      await api.post('/messages', isDoctor
        ? { patientId: active.patientId, text }
        : { doctorId: active.doctorId, text });
      setDraft('');
      await load();
    } catch (e: any) {
      toast({ title: 'Message not saved', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setSending(false);
    }
  };

  const myRole = isDoctor ? 'doctor' : 'patient';

  return (
    <PatientShell
      title="Messages"
      subtitle="Sample chat shared by the demo patient and demo doctor. Stored in this browser only."
      wide
      backTo={isDoctor ? '/doctor/dashboard' : '/patient/dashboard'}
      backLabel="Back to dashboard"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-16rem)] lg:min-h-[520px]">
        <aside className={`lg:col-span-4 xl:col-span-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden flex flex-col ${active ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-4 border-b border-slate-100 dark:border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 dark:text-white">{isDoctor ? 'Patients' : 'Doctors'}</h2>
              <span className="text-xs text-slate-400">{threads.length} conversations</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations..." aria-label="Search conversations"
                className="pl-9 h-9 rounded-full bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-sm" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading && <div className="p-6 text-center text-sm text-slate-400">Loading conversations...</div>}
            {!loading && error && (
              <div className="p-4 text-sm text-rose-700">
                {error} <button className="underline" onClick={() => { setLoading(true); void load(); }}>Retry</button>
              </div>
            )}
            {!loading && !error && filtered.length === 0 && <div className="p-6 text-center text-sm text-slate-400">No conversations yet.</div>}
            {filtered.map((t) => {
              const key = keyOf(t);
              const last = t.messages.slice(-1)[0];
              const isActive = key === activeKey;
              return (
                <button key={key} type="button" onClick={() => setActiveKey(key)} aria-current={isActive ? 'true' : undefined}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-colors ${isActive ? 'bg-blue-50 dark:bg-blue-500/10 ring-1 ring-blue-200 dark:ring-blue-500/30' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}>
                  {!isDoctor && t.doctorAvatar ? (
                    <img src={t.doctorAvatar} alt="" className="w-11 h-11 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 flex items-center justify-center font-semibold shrink-0">
                      {(t.title || 'U').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">{t.title}</span>
                      {last && <span className="text-[11px] text-slate-400 shrink-0">{timeAgo(last.ts)}</span>}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className={`text-xs truncate ${t.unread ? 'text-slate-800 dark:text-slate-100 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                        {last ? (last.senderRole === myRole ? `You: ${last.text}` : last.text) : 'Start a conversation'}
                      </span>
                      {!!t.unread && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" aria-label="Unread" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className={`lg:col-span-8 xl:col-span-9 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[480px] ${active ? 'flex' : 'hidden lg:flex'}`}>
          {active ? (
            <>
              <div className="p-4 border-b border-slate-100 dark:border-white/5 flex items-center gap-3">
                <button type="button" onClick={() => setActiveKey('')} className="lg:hidden p-2 -ml-1 rounded-full hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Back to conversations">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {!isDoctor && active.doctorAvatar ? (
                  <img src={active.doctorAvatar} alt="" className="w-11 h-11 rounded-full object-cover" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 flex items-center justify-center font-semibold">
                    {(isDoctor ? active.patientName : active.doctorName).slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-slate-900 dark:text-white truncate">{isDoctor ? active.patientName : active.doctorName}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{isDoctor ? (active.patientEmail || 'Sample patient') : (active.doctorSpecialty || 'Sample doctor')}</p>
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:block">Conversation ID: {active.patientId}:{active.doctorId}</span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/60 dark:bg-black/20">
                {active.messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-500 flex items-center justify-center mb-3"><MessageSquare className="w-6 h-6" /></div>
                    <p className="text-slate-600 dark:text-slate-300 font-medium">Start a sample conversation</p>
                    <p className="text-sm text-slate-400 mt-1 max-w-xs">Messages appear in both the patient and the doctor view.</p>
                  </div>
                )}
                {active.messages.map((m) => {
                  const mine = m.senderRole === myRole;
                  const read = isDoctor ? m.readByPatient : m.readByDoctor;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${mine ? 'bg-blue-600 text-white rounded-br-md' : 'bg-white dark:bg-zinc-800 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-white/5 rounded-bl-md'}`}>
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>
                        <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${mine ? 'text-blue-200' : 'text-slate-400'}`}>
                          {clock(m.ts)}
                          {mine && (read ? <CheckCheck className="w-3 h-3" aria-label="Seen in the other demo role" /> : <Check className="w-3 h-3" aria-label="Stored in this browser only" />)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-white/5 space-y-2">
                <div className="flex items-end gap-2">
                  <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={1}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
                    placeholder="Write a sample message... (Enter to send)" aria-label="Message text"
                    className="flex-1 min-h-[46px] max-h-32 resize-none rounded-2xl border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" />
                  <Button onClick={() => void send()} disabled={!draft.trim() || sending} className="h-[46px] w-[46px] p-0 rounded-2xl bg-blue-600 hover:bg-blue-700 shrink-0" aria-label="Send message">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400">Chat is local to this browser. One tick means saved only; two ticks mean the other demo role has opened it. No real delivery, no urgent or emergency help.</p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4"><User className="w-7 h-7 text-slate-300" /></div>
              <p className="font-medium text-slate-700 dark:text-slate-200">Select a conversation to start</p>
              <p className="text-sm text-slate-400 mt-1">Conversations are shared between the demo patient and demo doctor.</p>
            </div>
          )}
        </section>
      </div>
    </PatientShell>
  );
}
