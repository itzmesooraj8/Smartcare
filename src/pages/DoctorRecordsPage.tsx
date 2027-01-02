import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import {
  FileText, Search, RefreshCw, Calendar, PenLine, CheckCircle2, Clock, Send, Info, User,
} from 'lucide-react';

type Rec = {
  id: string; appointment_id?: string; patient_id?: string; patient_name?: string;
  visit_type?: string; concern?: string; assessment?: string; plan?: string; follow_up?: string;
  status: 'draft' | 'signed'; author?: string; signed_at?: string; created_at?: string;
};

type Appt = { id: string; patient_id?: string; patient_name?: string; appointment_time: string; reason?: string; status?: string; type?: string };

const statusTone: Record<string, string> = {
  draft: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20',
  signed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20',
};

export default function DoctorRecordsPage() {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const appointmentParam = searchParams.get('appointment');
  const patientParam = searchParams.get('patient');

  const [records, setRecords] = useState<Rec[]>([]);
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string>('');
  const [form, setForm] = useState({ visit_type: 'Visit summary', concern: '', assessment: '', plan: '', follow_up: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [recRes, apptRes]: any[] = await Promise.all([
        api.get('/medical-records').catch(() => ({ data: [] })),
        api.get('/appointments').catch(() => ({ data: [] })),
      ]);
      const recList: Rec[] = Array.isArray(recRes.data) ? recRes.data : [];
      const apptList: Appt[] = Array.isArray(apptRes.data) ? apptRes.data : [];
      setRecords(recList);
      setAppointments(apptList);
      return { recList, apptList };
    } catch {
      setError('Could not load visit notes.');
      return { recList: [], apptList: [] };
    } finally {
      setLoading(false);
    }
  }, []);

  const openRecord = (r: Rec) => {
    setActiveId(r.id);
    setForm({
      visit_type: r.visit_type || 'Visit summary',
      concern: r.concern || '',
      assessment: r.assessment || '',
      plan: r.plan || '',
      follow_up: r.follow_up || '',
    });
  };

  // Deep link from a completed appointment: open or create its draft note.
  useEffect(() => {
    (async () => {
      const { recList, apptList } = await load();
      if (appointmentParam) {
        const existing = recList.find((r) => String(r.appointment_id) === appointmentParam);
        if (existing) { openRecord(existing); return; }
        const appt = apptList.find((a) => String(a.id) === appointmentParam);
        if (appt) {
          try {
            const res: any = await api.post('/medical-records', {
              appointment_id: appointmentParam, visit_type: appt.reason ? `${appt.reason} — visit summary` : 'Visit summary',
            });
            const created: Rec = res.data;
            setRecords((prev) => [created, ...prev]);
            openRecord(created);
          } catch (e: any) {
            toast({ title: 'Could not start a note', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
          }
        }
      } else if (patientParam) {
        const first = recList.find((r) => String(r.patient_id) === patientParam) || recList[0];
        if (first) openRecord(first);
      } else {
        const first = recList.find((r) => r.status === 'draft') || recList[0];
        if (first) openRecord(first);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentParam, patientParam]);

  const active = records.find((r) => r.id === activeId) || null;

  // Visits without any note yet (completed or in consultation).
  const visitsToDocument = useMemo(
    () => appointments.filter((a) => {
      if (['cancelled'].includes(a.status || '')) return false;
      if (patientParam && String(a.patient_id) !== patientParam) return false;
      return !records.some((r) => String(r.appointment_id) === String(a.id));
    }).sort((a, b) => +new Date(b.appointment_time) - +new Date(a.appointment_time)),
    [appointments, records, patientParam],
  );

  const startNoteFor = async (appt: Appt) => {
    if (busy) return;
    setBusy(true);
    try {
      const res: any = await api.post('/medical-records', {
        appointment_id: appt.id, visit_type: appt.reason ? `${appt.reason} — visit summary` : 'Visit summary',
      });
      const created: Rec = res.data;
      setRecords((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
      openRecord(created);
      toast({ title: 'Draft started', description: 'Write the sample summary, then sign it to share with the patient.' });
    } catch (e: any) {
      toast({ title: 'Could not start a note', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusy(false);
    }
  };

  const save = async (sign: boolean) => {
    if (!active || busy) return;
    if (sign && (!form.concern.trim() || !form.assessment.trim() || !form.plan.trim())) {
      toast({ title: 'Complete the note first', description: 'Add a reason, assessment and plan before you sign.', variant: 'destructive' } as any);
      return;
    }
    setBusy(true);
    try {
      const res: any = await api.patch(`/medical-records/${active.id}`, { ...form, ...(sign ? { status: 'signed' } : {}) });
      const updated: Rec = res.data;
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
      toast({
        title: sign ? 'Summary signed and shared' : 'Draft saved',
        description: sign ? 'The patient can now read it in Medical records. Admin analytics now count it.' : 'Only you can see this draft.',
      });
      if (sign) {
        const fresh = await load();
        const still = fresh.recList.find((r) => r.id === updated.id);
        if (still) openRecord(still);
      }
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = records.filter((r) => !q
    || String(r.visit_type || '').toLowerCase().includes(q)
    || String(r.patient_name || '').toLowerCase().includes(q));
  const readOnly = active?.status === 'signed';

  return (
    <PatientShell
      title="Visit Notes"
      subtitle="Write a sample visit summary, sign it, and share it with the patient."
      backTo="/doctor/dashboard"
      backLabel="Back to dashboard"
      wide
      actions={<Button variant="outline" className="rounded-full" onClick={() => void load()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Sample workflow: complete a visit in My Schedule → write the summary here → sign it → the demo patient reads it in Medical records → admin analytics update. Data is fictional and local to this browser.</p>
      </div>

      {loading ? (
        <div className="h-64 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left: list and visits */}
          <div className="space-y-6 xl:sticky xl:top-8">
            <section className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm space-y-3">
              <h2 className="font-semibold text-slate-900 dark:text-white">Visits without a note</h2>
              {visitsToDocument.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">All your visits have a note.</p>
              ) : (
                <ul className="space-y-2">
                  {visitsToDocument.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-white/5 p-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> {a.patient_name || 'Demo Patient'}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{new Date(a.appointment_time).toLocaleDateString()} · {a.reason || 'Visit'} · {(a.status || '').replace('_', ' ')}</div>
                      </div>
                      <Button size="sm" variant="outline" className="rounded-full shrink-0" disabled={busy} onClick={() => void startNoteFor(a)}>
                        <PenLine className="w-3.5 h-3.5 mr-1" /> Note
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm space-y-3">
              <h2 className="font-semibold text-slate-900 dark:text-white">All notes ({records.length})</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patient or visit..." aria-label="Search notes"
                  className="pl-9 h-9 rounded-full bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-sm" />
              </div>
              <ul className="space-y-2 max-h-96 overflow-y-auto">
                {filtered.length === 0 && <li className="text-sm text-slate-500">No notes found.</li>}
                {filtered.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => openRecord(r)}
                      className={`w-full text-left p-3 rounded-2xl transition-colors ${r.id === activeId ? 'bg-blue-50 dark:bg-blue-500/10 ring-1 ring-blue-200 dark:ring-blue-500/30' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-white truncate">{r.visit_type || 'Visit summary'}</span>
                        <Badge variant="outline" className={`rounded-full text-[10px] ${statusTone[r.status] || ''}`}>{r.status}</Badge>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{r.patient_name || 'Demo Patient'} · {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Right: editor */}
          <div className="xl:col-span-2">
            {!active ? (
              <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-16 px-6">
                <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="font-semibold text-slate-900 dark:text-white">Select a visit to write a note</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Complete a visit first, then start a sample summary.</p>
                <Link to="/doctor/appointments" className="inline-block mt-4"><Button variant="outline" className="rounded-full">Open My Schedule</Button></Link>
              </div>
            ) : (
              <section className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{readOnly ? 'Signed summary (read only)' : 'Write sample visit summary'}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <User className="w-3.5 h-3.5" /> {active.patient_name || 'Demo Patient'}
                      <span>·</span> <Calendar className="w-3.5 h-3.5" /> {active.created_at ? new Date(active.created_at).toLocaleString() : '—'}
                    </p>
                  </div>
                  <Badge variant="outline" className={`rounded-full gap-1 ${statusTone[active.status]}`}>
                    {active.status === 'signed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />} {active.status}
                  </Badge>
                </div>

                {active.appointment_id && <p className="text-xs text-slate-400">Linked visit: {active.appointment_id}</p>}

                <div className="space-y-2">
                  <Label htmlFor="note-type">Visit title</Label>
                  <Input id="note-type" value={form.visit_type} disabled={readOnly} onChange={(e) => setForm({ ...form, visit_type: e.target.value })} className="rounded-xl h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note-concern">Reason for visit / concern</Label>
                  <Textarea id="note-concern" rows={2} value={form.concern} disabled={readOnly} onChange={(e) => setForm({ ...form, concern: e.target.value })}
                    placeholder="Sample: routine blood pressure review." className="rounded-xl resize-none" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note-assessment">Assessment (sample)</Label>
                  <Textarea id="note-assessment" rows={3} value={form.assessment} disabled={readOnly} onChange={(e) => setForm({ ...form, assessment: e.target.value })}
                    placeholder="Sample: readings were stable in this fictional scenario." className="rounded-xl resize-none" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note-plan">Plan (sample)</Label>
                  <Textarea id="note-plan" rows={3} value={form.plan} disabled={readOnly} onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    placeholder="Sample: keep tracking readings, return in three months." className="rounded-xl resize-none" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note-follow">Follow-up</Label>
                  <Input id="note-follow" value={form.follow_up} disabled={readOnly} onChange={(e) => setForm({ ...form, follow_up: e.target.value })}
                    placeholder="Sample: follow-up in 3 months" className="rounded-xl h-11" />
                </div>

                {readOnly ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Signed by {active.author || 'you'} on {active.signed_at ? new Date(active.signed_at).toLocaleString() : '—'}. The patient can read it.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button variant="outline" className="rounded-full" disabled={busy} onClick={() => void save(false)}>{busy ? 'Saving...' : 'Save draft'}</Button>
                    <Button className="rounded-full bg-blue-600 hover:bg-blue-700" disabled={busy} onClick={() => void save(true)}>
                      <Send className="w-4 h-4 mr-2" /> Sign & share with patient
                    </Button>
                  </div>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400">Signing a note for a visit also marks that visit completed if it is not yet closed. Signed notes cannot be changed.</p>
              </section>
            )}
          </div>
        </div>
      )}
    </PatientShell>
  );
}
