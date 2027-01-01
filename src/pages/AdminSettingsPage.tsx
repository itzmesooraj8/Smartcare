import React from 'react';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  SlidersHorizontal, ShieldCheck, User, Users, CalendarCheck, Mail, RotateCcw, CheckCircle2, Database, Info,
} from 'lucide-react';

const STORE_KEY = 'smartcare_admin_settings';

function loadSettings() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; }
}

const AdminSettingsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const saved = loadSettings();
  const [prefs, setPrefs] = React.useState({
    allowSignups: saved.allowSignups ?? true,
    autoConfirm: saved.autoConfirm ?? false,
    weeklyDigest: saved.weeklyDigest ?? true,
    showContacts: saved.showContacts ?? true,
  });
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const update = (key: keyof typeof prefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    toast({ title: 'Setting saved', description: 'This change is stored on this device.' });
  };

  const resetDemo = () => {
    setBusy(true);
    try {
      ['smartcare_demo_appointments', 'smartcare_demo_records', 'smartcare_demo_threads', 'smartcare_doctor_threads', 'smartcare_patient_settings'].forEach((k) => localStorage.removeItem(k));
      setConfirmReset(false);
      toast({ title: 'Demo data reset', description: 'Appointments, records and chats are back to the demo start. Reload to see it.' });
    } finally {
      setBusy(false);
    }
  };

  const soon = (title: string) => toast({ title, description: 'This option is not available in demo mode.' });

  const Row = ({ icon: Icon, id, label, desc, checked, onChange }: any) => (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <Label htmlFor={id} className="text-sm font-semibold text-slate-900 dark:text-white">{label}</Label>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
        </div>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );

  const Card = ({ title, desc, icon: Icon, children }: any) => (
    <section className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-white/5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );

  return (
    <PatientShell title="Settings" subtitle="Platform options and your admin account.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <Card title="Platform preferences" desc="Default options for the SmartCare site." icon={SlidersHorizontal}>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              <Row icon={Users} id="allow-signups" label="Allow new sign-ups" desc="Let new patients create an account on the site" checked={prefs.allowSignups} onChange={(v: boolean) => update('allowSignups', v)} />
              <Row icon={CalendarCheck} id="auto-confirm" label="Auto-confirm appointments" desc="New bookings are confirmed without review" checked={prefs.autoConfirm} onChange={(v: boolean) => update('autoConfirm', v)} />
              <Row icon={Mail} id="weekly-digest" label="Weekly summary email" desc="Send a weekly activity summary to admins" checked={prefs.weeklyDigest} onChange={(v: boolean) => update('weeklyDigest', v)} />
              <Row icon={ShieldCheck} id="show-contacts" label="Show contact details" desc="Display clinic address and phone on the public site" checked={prefs.showContacts} onChange={(v: boolean) => update('showContacts', v)} />
            </div>
            <p className="text-xs text-slate-400 mt-4">In demo mode, these options are saved on this device only.</p>
          </Card>

          <Card title="Security" desc="Protect the admin account." icon={ShieldCheck}>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" className="rounded-full flex-1" onClick={() => soon('Change password')}>
                Change password
              </Button>
              <Button variant="outline" className="rounded-full flex-1" onClick={() => soon('Two-factor login')}>
                Two-factor login
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Account" desc="Your admin account details." icon={User}>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Name</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{user?.name || user?.full_name || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{user?.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Role</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 capitalize">{user?.role || 'admin'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="mt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                  </span>
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="System" desc="Demo environment details." icon={Info}>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Application</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">SmartCare</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Data source</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">Demo mode (local browser data)</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Version</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">1.0.0</dd>
              </div>
            </dl>
          </Card>

          <Card title="Demo data" desc="Reset the sample data on this device." icon={Database}>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              This clears demo appointments, records and chats, then brings back the seed data. User accounts stay.
            </p>
            {confirmReset ? (
              <div className="flex flex-wrap gap-3">
                <Button variant="destructive" disabled={busy} onClick={resetDemo} className="rounded-full">
                  <RotateCcw className="mr-2 h-4 w-4" /> Yes, reset
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => setConfirmReset(false)} className="rounded-full">
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setConfirmReset(true)} className="rounded-full">
                <RotateCcw className="mr-2 h-4 w-4" /> Reset demo data
              </Button>
            )}
          </Card>
        </div>
      </div>
    </PatientShell>
  );
};

export default AdminSettingsPage;
