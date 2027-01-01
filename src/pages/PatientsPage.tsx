import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import apiFetch from '@/lib/api';
import { Search, Users, FileText, MessageSquare, Droplets, CalendarDays, RefreshCw } from 'lucide-react';

const PatientsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    (apiFetch as any).get('/patients')
      .then((res: any) => { const data = res?.data; setPatients(Array.isArray(data) ? data : []); })
      .catch(() => setPatients([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => !q
      || String(p.name || '').toLowerCase().includes(q)
      || String(p.email || '').toLowerCase().includes(q)
      || String(p.blood_group || '').toLowerCase().includes(q));
  }, [patients, search]);

  if (!user || (user.role !== 'doctor' && user.role !== 'admin')) {
    return (
      <PatientShell title="My Patients" subtitle="You do not have permission to view this page.">
        <div>
          <Button className="rounded-full bg-indigo-600 hover:bg-indigo-700" onClick={() => navigate('/dashboard')}>Go to dashboard</Button>
        </div>
      </PatientShell>
    );
  }

  return (
    <PatientShell
      title="My Patients"
      subtitle="Search your patient list and open their records."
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
            placeholder="Search by name, email or blood group..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
          />
        </div>
        <div className="text-sm text-slate-500 dark:text-slate-400 px-2">{filtered.length} of {patients.length} patients</div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
          <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">No patients found</h3>
          <p className="text-slate-500 dark:text-slate-400">{search ? 'Try a different search.' : 'Your patient list is empty.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p, i) => (
            <div key={p.id || i} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col">
              <div className="flex items-start gap-3">
                {p.avatar ? (
                  <img src={p.avatar} alt="" className="w-12 h-12 rounded-2xl object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                    {(p.name || 'P').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 dark:text-white truncate">{p.name || 'Unnamed patient'}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{p.email || 'No email'}</p>
                </div>
                {p.blood_group && (
                  <Badge variant="outline" className="rounded-full bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/20 shrink-0">
                    <Droplets className="w-3 h-3 mr-1" /> {p.blood_group}
                  </Badge>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
                <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Date of birth</dt>
                  <dd className="text-slate-800 dark:text-slate-100 font-medium mt-0.5 flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" /> {p.date_of_birth || '—'}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gender</dt>
                  <dd className="text-slate-800 dark:text-slate-100 font-medium mt-0.5">{p.gender || '—'}</dd>
                </div>
              </dl>

              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
                <Button variant="outline" className="rounded-full flex-1" onClick={() => navigate(`/doctor/records?patient=${p.user_id || p.id}`)}>
                  <FileText className="w-4 h-4 mr-2" /> Records
                </Button>
                <Button variant="ghost" className="rounded-full flex-1" onClick={() => navigate('/doctor/messages')}>
                  <MessageSquare className="w-4 h-4 mr-2" /> Message
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PatientShell>
  );
};

export default PatientsPage;
