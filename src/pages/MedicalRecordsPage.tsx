import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { FileText, Search, RefreshCw, Stethoscope, Calendar, Info } from 'lucide-react';

type Rec = {
  id: string; appointment_id?: string; doctor_id?: string; doctor_name?: string; patient_id?: string;
  visit_type?: string; concern?: string; assessment?: string; plan?: string; follow_up?: string;
  status: 'draft' | 'signed'; author?: string; signed_at?: string; created_at?: string;
};

export default function MedicalRecordsPage() {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [records, setRecords] = useState<Rec[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Rec | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/medical-records');
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load visit summaries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const q = search.trim().toLowerCase();
  const list = records.filter((r) => !q
    || String(r.visit_type || '').toLowerCase().includes(q)
    || String(r.assessment || '').toLowerCase().includes(q)
    || String(r.author || '').toLowerCase().includes(q));

  if (isDoctor) {
    return (
      <PatientShell title="Medical records" subtitle="Visit summaries you wrote." backTo="/doctor/dashboard" backLabel="Back to dashboard">
        <p className="text-sm text-slate-500">Doctors write and sign visit summaries from <Link className="text-blue-600 underline" to="/doctor/records">Visit Notes</Link>.</p>
      </PatientShell>
    );
  }

  return (
    <PatientShell
      title="Medical records"
      subtitle="Sample visit summaries signed by your demo clinician. Fictional data only."
      backTo="/patient/dashboard"
      backLabel="Back to dashboard"
      wide
      actions={<Button variant="outline" className="rounded-full" onClick={() => void load()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>These are sample summaries for this demo. They are stored in this browser only, are not encrypted and are not real medical records. Doctors write a note, sign it, and it appears here.</p>
      </div>

      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search visit summaries..." aria-label="Search records"
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5" />
        </div>
        <span className="text-sm text-slate-500 dark:text-slate-400 px-2">{list.length} summaries</span>
      </div>

      {loading ? (
        <div className="space-y-4">{[0, 1].map((i) => <div key={i} className="h-32 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}</div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
          <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-4"><Stethoscope className="w-8 h-8 text-slate-300" /></div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">No visit summaries yet</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-5">After a demo visit, the clinician signs a sample summary. It then appears here.</p>
          <Link to="/patient/appointments"><Button variant="outline" className="rounded-full">Go to my appointments</Button></Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {list.map((r) => (
            <article key={r.id} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 shrink-0"><FileText className="w-5 h-5" /></div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate">{r.visit_type || 'Visit summary'}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.author || 'Clinician'} · {r.signed_at ? new Date(r.signed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</p>
                  </div>
                </div>
                <Badge variant="outline" className="rounded-full bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20 shrink-0">Signed</Badge>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <div><dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Concern</dt><dd className="text-slate-800 dark:text-slate-200 line-clamp-2">{r.concern || '—'}</dd></div>
                <div><dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Assessment</dt><dd className="text-slate-800 dark:text-slate-200 line-clamp-2">{r.assessment || '—'}</dd></div>
              </dl>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/5 flex flex-wrap gap-2">
                <Button variant="outline" className="rounded-full" onClick={() => setSelected(r)}>Read full summary</Button>
                <Link to="/patient/messages"><Button variant="ghost" className="rounded-full">Ask in Messages</Button></Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <DialogContent className="sm:max-w-lg rounded-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.visit_type || 'Visit summary'} (sample)</DialogTitle>
            <DialogDescription>
              Signed by {selected?.author || 'clinician'}{selected?.signed_at ? ` on ${new Date(selected.signed_at).toLocaleString()}` : ''}. Fictional demo content.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <dl className="space-y-4 text-sm">
              <div><dt className="font-semibold text-slate-900 dark:text-white">Reason for visit</dt><dd className="text-slate-600 dark:text-slate-300 mt-1">{selected.concern || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-900 dark:text-white">Assessment (sample)</dt><dd className="text-slate-600 dark:text-slate-300 mt-1">{selected.assessment || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-900 dark:text-white">Plan (sample)</dt><dd className="text-slate-600 dark:text-slate-300 mt-1">{selected.plan || '—'}</dd></div>
              <div><dt className="font-semibold text-slate-900 dark:text-white">Follow-up</dt><dd className="text-slate-600 dark:text-slate-300 mt-1">{selected.follow_up || '—'}</dd></div>
              <p className="flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="w-4 h-4 shrink-0" /> This is a sample summary for a portfolio demo. It is not medical advice.
              </p>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </PatientShell>
  );
}
