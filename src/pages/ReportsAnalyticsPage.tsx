import React, { useEffect, useMemo, useState } from 'react';
import PatientShell from '@/components/layout/PatientShell';
import apiFetch from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

type Appt = { id: string; status?: string; patient_name?: string; patient_id?: string; appointment_time?: string };
type RecordRow = { id: string; status?: string };

const statusLabels: Array<[string, string]> = [
  ['pending', 'Requested'],
  ['confirmed', 'Confirmed'],
  ['in_progress', 'In consultation'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
];

const ReportsAnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appt[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      apiFetch.get('/appointments').then((r: any) => r.data).catch(() => []),
      apiFetch.get('/medical-records').then((r: any) => r.data).catch(() => []),
    ])
      .then(([a, r]) => {
        setAppointments(Array.isArray(a) ? a : []);
        setRecords(Array.isArray(r) ? r : []);
      })
      .catch(() => setError('Could not load your reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => {
    const byStatus = statusLabels.map(([key, label]) => ({
      label,
      count: appointments.filter((a) => (a.status || 'pending') === key).length,
    }));
    const patients = new Set(appointments.map((a) => String(a.patient_id || '')).filter(Boolean)).size;
    return {
      total: appointments.length,
      patients,
      signed: records.filter((r) => r.status === 'signed').length,
      draft: records.filter((r) => r.status === 'draft').length,
      byStatus,
    };
  }, [appointments, records]);

  const max = Math.max(1, ...counts.byStatus.map((s) => s.count));

  return (
    <PatientShell
      title="Reports"
      subtitle="Summary of your own sample visits and notes."
      backTo="/doctor/dashboard"
      backLabel="Back to dashboard"
      actions={
        <Button variant="outline" className="rounded-full" onClick={load}>
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      }
    >
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}
        </div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={load}>Retry</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'All visits', value: counts.total },
              { label: 'Patients seen', value: counts.patients },
              { label: 'Signed notes', value: counts.signed },
              { label: 'Draft notes', value: counts.draft },
            ].map((s) => (
              <div key={s.label} className="p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 shadow-sm">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{s.value}</div>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Visits by status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {counts.byStatus.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{s.label}</span>
                    <span className="text-slate-500 dark:text-slate-400">{s.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${Math.round((s.count / max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            Sample data from your own demo visits only. No real analytics service is used.
          </p>
        </>
      )}
    </PatientShell>
  );
};

export default ReportsAnalyticsPage;
