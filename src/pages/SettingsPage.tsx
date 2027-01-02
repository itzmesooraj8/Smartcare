import React, { useState } from 'react';
import PatientShell from '@/components/layout/PatientShell';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Bell, Shield, Smartphone, Mail, Lock, Eye, Download, Trash2, User, CheckCircle2,
} from 'lucide-react';

const STORE_KEY = 'smartcare_patient_settings';

function loadSettings() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; }
}

const SettingsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const saved = loadSettings();
  const [prefs, setPrefs] = useState({
    email: saved.email ?? true,
    sms: saved.sms ?? false,
    push: saved.push ?? true,
    visibility: saved.visibility ?? true,
  });

  const update = (key: keyof typeof prefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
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
    <PatientShell title="Settings" subtitle="Sample preferences. Saved on this device only. No alerts are sent." backTo={user?.role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard'} backLabel="Back to dashboard">
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <p>Demo settings. Toggles are stored in this browser and do not send email, SMS or push messages. Password, two-factor, download and delete are not available in this demo.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <Card title="Notifications" desc="Choose how we remind you about visits and results." icon={Bell}>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              <Row icon={Mail} id="email-notifications" label="Email notifications" desc="Visit reminders and updates by email" checked={prefs.email} onChange={(v: boolean) => update('email', v)} />
              <Row icon={Smartphone} id="sms-notifications" label="SMS notifications" desc="Text messages for urgent updates" checked={prefs.sms} onChange={(v: boolean) => update('sms', v)} />
              <Row icon={Bell} id="push-notifications" label="Push notifications" desc="Alerts in your browser" checked={prefs.push} onChange={(v: boolean) => update('push', v)} />
            </div>
          </Card>

          <Card title="Privacy and security (demo only)" desc="These toggles are visual samples. They do not change real access." icon={Shield}>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              <Row icon={Eye} id="profile-visibility" label="Profile visibility" desc="Allow your care team to view your profile" checked={prefs.visibility} onChange={(v: boolean) => update('visibility', v)} />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              <Button variant="outline" className="rounded-full flex-1" onClick={() => soon('Change password')}>
                <Lock className="mr-2 h-4 w-4" /> Change password
              </Button>
              <Button variant="outline" className="rounded-full flex-1" onClick={() => soon('Two-factor authentication')}>
                <Shield className="mr-2 h-4 w-4" /> Two-factor login
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Account" desc="Your account details at a glance." icon={User}>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Name</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{user?.name || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">{user?.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Account type</dt>
                <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 capitalize">{user?.role || 'patient'}</dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="mt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Local demo account
                  </span>
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Data management (not available in demo)" desc="These actions are disabled in this demo. Clear site data in your browser to remove sample data." icon={Download}>
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start rounded-xl h-11" onClick={() => soon('Download my data')}>
                <Download className="mr-2 h-4 w-4" /> Download my data
              </Button>
              <Button variant="outline" className="w-full justify-start rounded-xl h-11 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/20 dark:hover:bg-rose-500/10" onClick={() => soon('Delete account')}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete account
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </PatientShell>
  );
};

export default SettingsPage;
