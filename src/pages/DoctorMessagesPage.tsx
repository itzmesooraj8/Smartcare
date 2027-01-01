import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Send, Search, Check, CheckCheck, User, MessageSquare, CalendarPlus } from 'lucide-react';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import apiFetch from '@/lib/api';

type ChatMessage = { id: string; from: 'me' | 'patient'; text: string; ts: number };
type Thread = { messages: ChatMessage[]; unread: number };

const STORE_KEY = 'smartcare_doctor_threads';

function loadThreads(): Record<string, Thread> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const now = Date.now();
  return {
    '101': {
      unread: 1,
      messages: [
        { id: 'p1', from: 'patient', text: 'Hello doctor, I wanted to ask about my blood pressure medicine.', ts: now - 1000 * 60 * 60 * 5 },
        { id: 'p2', from: 'me', text: 'Hello. Please share your latest readings and I will review them.', ts: now - 1000 * 60 * 60 * 4 },
        { id: 'p3', from: 'patient', text: 'Thank you. My last reading was 120 over 80.', ts: now - 1000 * 60 * 45 },
      ],
    },
    '102': {
      unread: 0,
      messages: [
        { id: 'p4', from: 'patient', text: 'Can I move my appointment to next week?', ts: now - 1000 * 60 * 60 * 22 },
      ],
    },
  };
}

function saveThreads(t: Record<string, Thread>) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(t)); } catch { /* ignore */ }
}

const timeAgo = (ts: number) => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'Now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const clock = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function DoctorMessagesPage() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<any[]>([]);
  const [threads, setThreads] = useState<Record<string, Thread>>(() => loadThreads());
  const [activeId, setActiveId] = useState('');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (apiFetch as any).get('/patients')
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setPatients(list);
        if (list.length && !activeId) {
          const first = list.find((p: any) => loadThreads()[String(p.id)]?.messages?.length);
          setActiveId(String((first || list[0]).id));
        }
      })
      .catch(() => setPatients([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeId, threads]);

  const activePatient = patients.find((p) => String(p.id) === activeId);
  const activeThread = threads[activeId];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients
      .filter((p) => !q || String(p.name || '').toLowerCase().includes(q) || String(p.email || '').toLowerCase().includes(q))
      .sort((a, b) => (threads[String(b.id)]?.messages?.slice(-1)[0]?.ts || 0) - (threads[String(a.id)]?.messages?.slice(-1)[0]?.ts || 0));
  }, [patients, search, threads]);

  const openThread = (id: string) => {
    setActiveId(id);
    setThreads((prev) => {
      const t = prev[id];
      if (!t || !t.unread) return prev;
      const next = { ...prev, [id]: { ...t, unread: 0 } };
      saveThreads(next);
      return next;
    });
  };

  const send = () => {
    const text = draft.trim();
    if (!text || !activeId) return;
    const msg: ChatMessage = { id: `m-${Date.now()}`, from: 'me', text, ts: Date.now() };
    setThreads((prev) => {
      const cur = prev[activeId] || { messages: [], unread: 0 };
      const next = { ...prev, [activeId]: { messages: [...cur.messages, msg], unread: 0 } };
      saveThreads(next);
      return next;
    });
    setDraft('');
    toast({ title: 'Message sent', description: activePatient ? `${activePatient.name} will see it in their inbox.` : undefined });
  };

  const quickReplies = ['How are you feeling today?', 'Please bring your medicine list to the next visit.', 'Your test results are ready to review.'];

  return (
    <PatientShell title="Messages" subtitle="Talk to your patients in one place." wide>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-15rem)] lg:min-h-[540px]">
        {/* Patient list */}
        <aside className={`lg:col-span-4 xl:col-span-3 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden flex flex-col ${activeId ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-4 border-b border-slate-100 dark:border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 dark:text-white">Patients</h2>
              <span className="text-xs text-slate-400">{patients.length} contacts</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patients..." className="pl-9 h-9 rounded-full bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-sm" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filtered.length === 0 && <div className="p-6 text-center text-sm text-slate-400">No patients found.</div>}
            {filtered.map((p) => {
              const id = String(p.id);
              const t = threads[id];
              const last = t?.messages?.slice(-1)[0];
              const active = id === activeId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => openThread(id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-colors ${active ? 'bg-indigo-50 dark:bg-indigo-500/10 ring-1 ring-indigo-200 dark:ring-indigo-500/30' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}
                >
                  {p.avatar ? (
                    <img src={p.avatar} alt="" className="w-11 h-11 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-semibold shrink-0">
                      {(p.name || 'P').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.name}</span>
                      {last && <span className="text-[11px] text-slate-400 shrink-0">{timeAgo(last.ts)}</span>}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className={`text-xs truncate ${t?.unread ? 'text-slate-800 dark:text-slate-100 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                        {last ? (last.from === 'me' ? `You: ${last.text}` : last.text) : 'Send a message'}
                      </span>
                      {!!t?.unread && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chat */}
        <section className={`lg:col-span-8 xl:col-span-9 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[520px] ${activeId ? 'flex' : 'hidden lg:flex'}`}>
          {activePatient ? (
            <>
              <div className="p-4 border-b border-slate-100 dark:border-white/5 flex items-center gap-3">
                <button type="button" onClick={() => setActiveId('')} className="lg:hidden p-2 -ml-1 rounded-full hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Back to patients">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {activePatient.avatar ? (
                  <img src={activePatient.avatar} alt="" className="w-11 h-11 rounded-full object-cover" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-semibold">
                    {(activePatient.name || 'P').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-slate-900 dark:text-white truncate">{activePatient.name}</h2>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activePatient.email || 'Patient'}{activePatient.blood_group ? ` · ${activePatient.blood_group}` : ''}
                  </p>
                </div>
                <Link to="/doctor/appointments" className="shrink-0">
                  <Button variant="outline" size="sm" className="rounded-full hidden sm:inline-flex">
                    <CalendarPlus className="w-4 h-4 mr-1.5" /> Schedule
                  </Button>
                </Link>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/60 dark:bg-black/20">
                {(!activeThread || activeThread.messages.length === 0) && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 flex items-center justify-center mb-3">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 font-medium">Start a conversation</p>
                    <p className="text-sm text-slate-400 mt-1 max-w-xs">Send {activePatient.name} a message about their care.</p>
                  </div>
                )}
                {activeThread?.messages.map((m) => {
                  const mine = m.from === 'me';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${mine ? 'bg-indigo-600 text-white rounded-br-md' : 'bg-white dark:bg-zinc-800 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-white/5 rounded-bl-md'}`}>
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>
                        <div className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${mine ? 'text-indigo-200' : 'text-slate-400'}`}>
                          {clock(m.ts)}
                          {mine && (m.id.startsWith('m-') ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-white/5 space-y-3">
                {(!activeThread || activeThread.messages.length === 0) && (
                  <div className="flex flex-wrap gap-2">
                    {quickReplies.map((q) => (
                      <button key={q} type="button" onClick={() => setDraft(q)} className="text-xs font-medium px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <Textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                    }}
                    placeholder="Write a message... (Enter to send)"
                    rows={1}
                    className="flex-1 min-h-[46px] max-h-32 resize-none rounded-2xl border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
                  />
                  <Button onClick={send} disabled={!draft.trim()} className="h-[46px] w-[46px] p-0 rounded-2xl bg-indigo-600 hover:bg-indigo-700 shrink-0" aria-label="Send message">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400">Do not share urgent or emergency advice in chat. Ask the patient to call emergency services.</p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-4">
                <User className="w-7 h-7 text-slate-300" />
              </div>
              <p className="font-medium text-slate-700 dark:text-slate-200">Select a patient to start</p>
              <p className="text-sm text-slate-400 mt-1">Messages stay private between you and your patient.</p>
            </div>
          )}
        </section>
      </div>
    </PatientShell>
  );
}
