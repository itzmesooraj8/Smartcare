import React, { useMemo, useState } from 'react';
import { FileText, Download, Calendar, Search, FlaskConical, Clock, CheckCircle2, ArrowUpRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

type LabResult = {
  id: string;
  test: string;
  category: string;
  date: string;
  status: 'ready' | 'pending';
  result: string;
  reference: string;
  flag?: 'normal' | 'attention';
  doctor: string;
};

// Example reports only. Every value below is fictional sample data.
const LAB_RESULTS: LabResult[] = [
  { id: '1', test: 'Complete Blood Count', category: 'Hematology', date: '2026-12-10', status: 'ready', result: 'Normal', reference: 'Within range', flag: 'normal', doctor: 'Dr. Sarah Johnson' },
  { id: '2', test: 'Lipid Panel', category: 'Biochemistry', date: '2026-12-08', status: 'ready', result: 'LDL 148 mg/dL', reference: 'LDL < 100 mg/dL', flag: 'attention', doctor: 'Dr. Sarah Johnson' },
  { id: '3', test: 'HbA1c', category: 'Diabetes', date: '2026-12-05', status: 'ready', result: '6.8%', reference: 'Below 5.7%', flag: 'attention', doctor: 'Dr. Michael Chen' },
  { id: '4', test: 'Thyroid Function', category: 'Hormones', date: '2026-12-15', status: 'pending', result: '—', reference: 'TSH 0.4 – 4.0 mIU/L', doctor: 'Dr. Emily Rodriguez' },
];

const fmtDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const LabResultsCenter: React.FC = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<'all' | 'ready' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LAB_RESULTS
      .filter((r) => (tab === 'all' ? true : r.status === tab))
      .filter((r) => !q || r.test.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.doctor.toLowerCase().includes(q))
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [tab, search]);

  const readyCount = LAB_RESULTS.filter((r) => r.status === 'ready').length;
  const pendingCount = LAB_RESULTS.filter((r) => r.status === 'pending').length;
  const attentionCount = LAB_RESULTS.filter((r) => r.flag === 'attention').length;

  const download = (r: LabResult) => {
    const text = [
      'SmartCare EXAMPLE Lab Report (fictional demo data)',
      '====================================================',
      'NOT A REAL MEDICAL REPORT',
      `Test: ${r.test}`,
      `Category: ${r.category}`,
      `Date: ${fmtDate(r.date)}`,
      `Ordered by: ${r.doctor}`,
      `Result: ${r.result}`,
      `Reference: ${r.reference}`,
      `Status: ${r.status === 'ready' ? 'Ready' : 'Pending'}`,
      '',
      'This is an example report from a portfolio demo. It is not medical advice.',
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.test.replace(/\s+/g, '-').toLowerCase()}-${r.date}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Download started', description: `${r.test} result downloaded.` });
  };

  const tabs: Array<{ id: 'all' | 'ready' | 'pending'; label: string; count: number }> = [
    { id: 'all', label: 'All results', count: LAB_RESULTS.length },
    { id: 'ready', label: 'Ready', count: readyCount },
    { id: 'pending', label: 'Pending', count: pendingCount },
  ];

  return (
    <PatientShell
      title="Lab results"
      subtitle="Example lab reports for the demo. All values are fictional samples."
      backTo="/patient/dashboard"
      backLabel="Back to dashboard"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>These four reports are examples only. They do not belong to you or to any real person. Downloads are plain text files marked as examples.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"><CheckCircle2 className="w-5 h-5" /></div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ready</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{readyCount}</div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"><Clock className="w-5 h-5" /></div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{pendingCount}</div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"><FlaskConical className="w-5 h-5" /></div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Needs review</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{attentionCount}</div>
          </div>
        </div>
      </div>

      {/* Tabs + search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-2xl p-1 w-fit">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 h-10 rounded-xl text-sm font-medium transition-colors ${tab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tests..."
            className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/70"
          />
        </div>
      </div>

      {/* Results list */}
      {list.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl py-16 text-center">
          <FlaskConical className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No lab results found.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {list.map((r) => (
            <div key={r.id} className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${r.status === 'ready' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' : 'bg-slate-100 text-slate-400 dark:bg-white/5'}`}>
                  <FileText className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{r.test}</h3>
                    <span className="text-xs text-slate-400">· {r.category}</span>
                    <Badge
                      variant="outline"
                      className={`rounded-full capitalize ${r.status === 'ready'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/20'
                        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/20'}`}
                    >
                      {r.status}
                    </Badge>
                    {r.flag === 'attention' && (
                      <Badge variant="outline" className="rounded-full bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/20">
                        Review with doctor
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {fmtDate(r.date)}</span>
                    <span>Ordered by {r.doctor}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className={`text-lg font-bold ${r.flag === 'attention' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>{r.status === 'ready' ? r.result : 'Awaiting result'}</span>
                    <span className="text-xs text-slate-400">Reference: {r.reference}</span>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={r.status === 'pending'}
                    onClick={() => download(r)}
                    className="rounded-full"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download
                  </Button>
                  {r.status === 'ready' && (
                    <Link to="/patient/messages">
                      <Button size="sm" variant="ghost" className="rounded-full text-indigo-600 dark:text-indigo-400">
                        Ask in Messages <ArrowUpRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-400 text-center">
        Example reports for a portfolio demo, not medical results or advice.
      </p>
    </PatientShell>
  );
};

export default LabResultsCenter;
