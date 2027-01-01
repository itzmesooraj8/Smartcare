import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { FileText, Search, RefreshCw, Lock, User, Calendar, MessageSquare } from 'lucide-react';

export default function DoctorRecordsPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      (api as any).get('/medical-records').then((r: any) => r.data).catch(() => []),
      (api as any).get('/patients').then((r: any) => r.data).catch(() => []),
    ])
      .then(([recs, pats]) => {
        setRecords(Array.isArray(recs) ? recs : []);
        setPatients(Array.isArray(pats) ? pats : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const patientName = (rec: any) => {
    const p = patients.find((x) => String(x.user_id) === String(rec.patient_id) || String(x.id) === String(rec.patient_id));
    return p?.name || rec.patient_name || 'Demo Patient';
  };

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records
      .slice()
      .reverse()
      .map((r) => ({ ...r, patient_name: patientName(r) }))
      .filter((r) => !q
        || String(r.visit_type || '').toLowerCase().includes(q)
        || String(r.patient_name || '').toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records, patients, search]);

  const visitType = (rec: any) => {
    if (rec.visit_type && typeof rec.visit_type === 'string' && !rec.visit_type.includes('{')) return rec.visit_type;
    return 'Visit record';
  };

  return (
    <PatientShell
      title="Medical Records"
      subtitle="Review visit records shared by your patients."
      actions={
        <Button variant="outline" className="rounded-full" onClick={load}>
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      }
    >
      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="Search by patient or visit type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
          />
        </div>
        <div className="text-sm text-slate-500 dark:text-slate-400 px-2">{list.length} records</div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
          <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">No records yet</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-5">Records appear here after a patient saves a visit note.</p>
          <Link to="/patients">
            <Button className="rounded-full bg-indigo-600 hover:bg-indigo-700">
              <User className="w-4 h-4 mr-2" /> View patients
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((rec, i) => (
            <div key={rec.id || i} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm hover:shadow-md transition-all">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{visitType(rec)}</h3>
                    <Badge variant="outline" className="rounded-full capitalize gap-1 bg-slate-50 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10">
                      <Lock className="w-3 h-3" /> Encrypted
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300 mt-2">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-4 h-4 text-slate-400" /> {rec.patient_name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {rec.created_at ? new Date(rec.created_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'No date'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    Clinical details are encrypted on the patient device. Ask the patient to share them from their secure vault.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
                <Link to="/doctor/messages">
                  <Button variant="outline" className="rounded-full">
                    <MessageSquare className="w-4 h-4 mr-2" /> Message patient
                  </Button>
                </Link>
                <Link to="/patients">
                  <Button variant="ghost" className="rounded-full">
                    <User className="w-4 h-4 mr-2" /> Patient list
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </PatientShell>
  );
}
