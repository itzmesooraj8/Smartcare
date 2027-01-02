import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Stethoscope, Star, MapPin, Clock, ChevronRight, Mail, CheckCircle2, XCircle, Info } from 'lucide-react';

type Staff = {
  id: any; name?: string; full_name?: string; email?: string; specialization?: string; specialty?: string;
  rating?: number; reviewCount?: number; experience?: string; location?: string; avatar?: string; image?: string; verification?: string;
};

const verifyTone: Record<string, string> = {
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20',
  pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/20',
};

export default function AdminStaffPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<Staff[]>([]);
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [verifyFilter, setVerifyFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/doctors');
      setDoctors(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const setVerification = async (d: Staff, verification: 'verified' | 'pending' | 'rejected') => {
    if (busyId) return;
    setBusyId(String(d.id));
    try {
      await api.patch(`/doctors/${encodeURIComponent(String(d.id))}`, { verification });
      setDoctors((prev) => prev.map((x) => (String(x.id) === String(d.id) ? { ...x, verification } : x)));
      toast({ title: 'Review status updated', description: `${d.full_name || d.name} is marked ${verification} in this demo.` });
    } catch (e: any) {
      toast({ title: 'Could not update review status', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setBusyId(null);
    }
  };

  const specialties = ['All', ...Array.from(new Set(doctors.map((d) => d.specialty || d.specialization || 'General')))];
  const q = query.trim().toLowerCase();
  const visible = doctors
    .filter((d) => specialty === 'All' || (d.specialty || d.specialization || 'General') === specialty)
    .filter((d) => verifyFilter === 'all' || (d.verification || 'pending') === verifyFilter)
    .filter((d) => !q
      || (d.full_name || d.name || '').toLowerCase().includes(q)
      || (d.specialty || d.specialization || '').toLowerCase().includes(q)
      || (d.location || '').toLowerCase().includes(q)
      || (d.email || '').toLowerCase().includes(q));

  const counts = {
    verified: doctors.filter((d) => (d.verification || 'pending') === 'verified').length,
    pending: doctors.filter((d) => (d.verification || 'pending') === 'pending').length,
    rejected: doctors.filter((d) => (d.verification || 'pending') === 'rejected').length,
  };

  return (
    <PatientShell
      wide
      title="Staff review"
      subtitle="Sample doctors, their profile details and review status. Verification is a demo workflow and is not a real check."
      actions={
        <div className="flex items-center gap-2 px-4 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
          <Stethoscope className="w-4 h-4 text-blue-500" /> {doctors.length} sample doctors
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>All clinical details, ratings and credentials are fictional samples. Use Verify / Reject to practise the staff review workflow.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[['verified', 'Verified'], ['pending', 'Pending review'], ['rejected', 'Rejected']].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setVerifyFilter(verifyFilter === key ? 'all' : key)} aria-pressed={verifyFilter === key}
            className={`text-left p-4 rounded-2xl border shadow-sm transition-all ${verifyFilter === key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-zinc-900/70 border-slate-200/70 dark:border-white/10 hover:border-blue-400/60'}`}>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${verifyFilter === key ? 'text-blue-100' : 'text-slate-500'}`}>{label}</div>
            <div className={`text-2xl font-bold mt-1 ${verifyFilter === key ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{counts[key as keyof typeof counts]}</div>
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, specialty or clinic" aria-label="Search staff"
            className="pl-10 h-11 rounded-xl bg-white dark:bg-zinc-900" />
        </div>
        <div className="flex flex-wrap gap-2">
          {specialties.map((s) => (
            <button key={s} type="button" onClick={() => setSpecialty(s)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${specialty === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-zinc-900 border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-blue-400/60'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500 bg-white dark:bg-zinc-900/70 rounded-3xl border border-slate-200/70 dark:border-white/10">Loading sample staff…</div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-zinc-900/70 rounded-3xl border border-slate-200/70 dark:border-white/10">
          <Stethoscope className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No doctors match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visible.map((d) => {
            const name = d.full_name || d.name || 'Doctor';
            const spec = d.specialty || d.specialization || 'General';
            const photo = d.avatar || d.image;
            const verification = d.verification || 'pending';
            const busy = busyId === String(d.id);
            return (
              <div key={d.id} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm hover:shadow-md transition-all p-6 flex flex-col">
                <div className="flex items-start gap-4">
                  {photo ? <img src={photo} alt={`${name} sample photo`} className="w-16 h-16 rounded-2xl object-cover shrink-0" /> : <div className="w-16 h-16 rounded-2xl bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0"><Stethoscope className="w-7 h-7" /></div>}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white truncate">{name}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">{spec}</span>
                      <Badge variant="outline" className={`rounded-full text-[10px] capitalize ${verifyTone[verification]}`}>{verification}</Badge>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2 text-sm text-slate-600 dark:text-slate-300">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="font-semibold text-slate-900 dark:text-white">{d.rating ?? '—'}</span>
                      <span className="text-xs text-slate-400">· {d.reviewCount ?? 0} sample reviews</span>
                    </div>
                  </div>
                </div>

                <dl className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-blue-500 shrink-0" /><span className="truncate">{d.location || 'Sample clinic'}</span></div>
                  <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-blue-500 shrink-0" /><span className="truncate">{d.experience || 'Sample experience'}</span></div>
                  <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-blue-500 shrink-0" /><span className="truncate">{d.email || 'Email not set'}</span></div>
                </dl>

                <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
                  <Button size="sm" variant="outline" className="rounded-full flex-1" disabled={busy || verification === 'verified'} onClick={() => void setVerification(d, 'verified')}>
                    <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" /> Verify
                  </Button>
                  <Button size="sm" variant="ghost" className="rounded-full flex-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10" disabled={busy || verification === 'rejected'} onClick={() => void setVerification(d, 'rejected')}>
                    <XCircle className="w-4 h-4 mr-1.5" /> Reject
                  </Button>
                  <Link to={`/doctors/${d.id}`} className="w-full">
                    <Button variant="ghost" className="w-full rounded-full">View profile <ChevronRight className="w-4 h-4 ml-1" /></Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PatientShell>
  );
}
