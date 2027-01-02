import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Info, Save, Stethoscope, User } from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const isDoctor = user?.role === 'doctor';
  const isAdmin = user?.role === 'admin';
  const dashboardHref = isAdmin ? '/admin/dashboard' : isDoctor ? '/doctor/dashboard' : '/patient/dashboard';
  const [name, setName] = useState(user?.full_name || user?.name || '');
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' } as any);
      return;
    }
    setSaving(true);
    try {
      const res: any = await api.patch('/users/me', { name: name.trim(), full_name: name.trim() });
      const updated = res.data || {};
      updateUser({ name: updated.full_name || updated.name || name.trim(), full_name: updated.full_name || name.trim() } as any);
      toast({ title: 'Profile saved', description: 'Your sample profile is updated in this browser.' });
    } catch (err: any) {
      toast({ title: 'Save failed', description: err?.response?.data?.detail || 'Please try again.', variant: 'destructive' } as any);
    } finally {
      setSaving(false);
    }
  };

  const displayName = name || user?.name || 'User';

  return (
    <PatientShell
      title="Profile"
      subtitle="Edit your sample account details."
      backTo={dashboardHref}
      backLabel="Back to dashboard"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
        <Info className="w-4 h-4 mt-0.5 shrink-0" />
        <p>Sample account. Do not enter real personal or medical information. Changes stay in this browser.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-6 shadow-sm text-center space-y-3">
          <Avatar className="h-24 w-24 mx-auto border-4 border-blue-100 dark:border-blue-500/20">
            <AvatarImage src={user?.avatar} />
            <AvatarFallback className="bg-blue-100 text-blue-700 text-2xl font-bold">{displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{displayName}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 capitalize">
            {isDoctor ? <Stethoscope className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />} Sample {user?.role} account
          </span>
        </section>

        <section className="lg:col-span-2 bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl p-6 shadow-sm">
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white mb-4">Account details</h2>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Display name</Label>
              <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-xl max-w-md" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">Email (read only)</Label>
              <Input id="profile-email" value={user?.email || ''} readOnly disabled className="h-11 rounded-xl max-w-md" />
              <p className="text-xs text-slate-500">Email and role come from the demo account and cannot be edited here.</p>
            </div>
            <Button type="submit" disabled={saving} className="rounded-full bg-blue-600 hover:bg-blue-700">
              <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save profile'}
            </Button>
          </form>

          {isDoctor && (
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-white/5 space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-white">Doctor profile & availability</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Specialty, clinic, focus areas, visit type and availability note are edited on the doctor profile page.</p>
              <Link to={`/doctors/${user?.id}`}><Button variant="outline" className="rounded-full">Open doctor profile</Button></Link>
            </div>
          )}
        </section>
      </div>
    </PatientShell>
  );
}
