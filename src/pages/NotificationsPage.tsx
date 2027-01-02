import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Bell, Calendar, FileText, MessageSquare, RefreshCw } from 'lucide-react';

type Item = { id: string; type: 'appointment' | 'record' | 'message'; title: string; body?: string; ts: number; link?: string };

const iconFor = (t: string) => (t === 'message' ? MessageSquare : t === 'record' ? FileText : Calendar);

export default function NotificationsPage() {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await api.get('/notifications');
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <PatientShell
      title="Notifications"
      subtitle="Sample notifications built from your demo visits, summaries and messages."
      backTo={isDoctor ? '/doctor/dashboard' : '/patient/dashboard'}
      backLabel="Back to dashboard"
      actions={<Button variant="outline" className="rounded-full" onClick={() => void load()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh</Button>}
    >
      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />)}</div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/70 border border-dashed border-slate-300 dark:border-white/10 rounded-3xl text-center py-14 px-6">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-900 dark:text-white">No notifications</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">New sample activity will show up here.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => {
            const Icon = iconFor(n.type);
            return (
              <li key={n.id}>
                <Link to={n.link || '#'} className="flex items-start gap-4 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 hover:border-blue-400/60 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                    {n.body && <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{n.body}</p>}
                    <p className="text-xs text-slate-400 mt-1">{new Date(n.ts).toLocaleString()}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400 text-center">Sample notifications only. No email, SMS or push messages are sent.</p>
    </PatientShell>
  );
}
