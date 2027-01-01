import React from 'react';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Search, Users, ShieldAlert, Check, X, UserCog } from 'lucide-react';

type User = { id: string; email: string; full_name?: string; name?: string; role: 'patient' | 'doctor' | 'admin'; created_at?: string; avatar?: string };

const roleTone: Record<string, string> = {
  admin: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  doctor: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  patient: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
};

const FILTERS: Array<{ id: 'all' | 'patient' | 'doctor' | 'admin'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'patient', label: 'Patients' },
  { id: 'doctor', label: 'Doctors' },
  { id: 'admin', label: 'Admins' },
];

const AdminUsersPage = () => {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [users, setUsers] = React.useState<User[]>([]);
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'patient' | 'doctor' | 'admin'>('all');
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res: any = await api.get('/admin/users');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast({ title: 'Could not load users', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => { load(); }, [load]);

  const counts = {
    all: users.length,
    patient: users.filter((u) => u.role === 'patient').length,
    doctor: users.filter((u) => u.role === 'doctor').length,
    admin: users.filter((u) => u.role === 'admin').length,
  };

  const q = query.trim().toLowerCase();
  const visible = users
    .filter((u) => (filter === 'all' ? true : u.role === filter))
    .filter((u) => !q || (u.full_name || u.name || '').toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    .sort((a, b) => (a.full_name || a.name || '').localeCompare(b.full_name || b.name || ''));

  const changeRole = async (u: User, role: string) => {
    if (role === u.role) return;
    setBusyId(u.id);
    try {
      const res: any = await api.patch(`/admin/users/${u.id}`, { role });
      const updated = res.data;
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...updated } : x)));
      toast({ title: 'Role updated', description: `${u.full_name || u.name} is now ${role}.` });
    } catch (e: any) {
      toast({ title: 'Could not change role', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (u: User) => {
    setBusyId(u.id);
    try {
      await api.delete(`/admin/users/${u.id}`);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      setConfirmId(null);
      toast({ title: 'User deleted', description: `${u.full_name || u.name} was removed.` });
    } catch (e: any) {
      toast({ title: 'Could not delete user', description: e?.response?.data?.detail || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PatientShell
      wide
      title="Users"
      subtitle="Search accounts, change roles and remove users."
      actions={
        <div className="flex items-center gap-2 px-4 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
          <Users className="w-4 h-4 text-indigo-500" /> {users.length} accounts
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`text-left p-4 rounded-2xl border shadow-sm transition-all ${
              filter === f.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-500/25'
                : 'bg-white dark:bg-zinc-900/70 border-slate-200/70 dark:border-white/10 hover:border-indigo-400/60'
            }`}
          >
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${filter === f.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{f.label}</div>
            <div className={`text-2xl font-bold mt-1 ${filter === f.id ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{loading ? '—' : counts[f.id]}</div>
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email"
              className="pl-10 h-11 rounded-xl"
              aria-label="Search users"
            />
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 shrink-0">
            {visible.length} of {counts[filter]} shown
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {loading ? (
            <div className="p-8 text-sm text-slate-500 text-center">Loading users…</div>
          ) : visible.length === 0 ? (
            <div className="p-10 text-center">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No users match your search.</p>
            </div>
          ) : (
            visible.map((u, i) => {
              const name = u.full_name || u.name || 'User';
              const isMe = String(me?.id) === String(u.id);
              const busy = busyId === u.id;
              return (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.3) }}
                  className="flex flex-col lg:flex-row lg:items-center gap-4 p-4 sm:p-5 hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {u.avatar ? (
                      <img src={u.avatar} alt="" className="w-11 h-11 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 flex items-center justify-center font-bold shrink-0">
                        {name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate flex items-center gap-2">
                        {name}
                        {isMe && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">You</span>}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400 truncate">{u.email}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${roleTone[u.role] || roleTone.patient}`}>{u.role}</span>
                    <span className="text-xs text-slate-400 hidden sm:inline">
                      Joined {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </span>

                    <label className="relative inline-flex items-center">
                      <UserCog className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                      <select
                        value={u.role}
                        disabled={busy || isMe}
                        onChange={(e) => changeRole(u, e.target.value)}
                        aria-label={`Role for ${name}`}
                        title={isMe ? 'You cannot change your own role' : 'Change role'}
                        className="appearance-none h-9 pl-9 pr-8 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-medium text-slate-700 dark:text-slate-200 capitalize disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-300/50"
                      >
                        <option value="patient">Patient</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </label>

                    {confirmId === u.id ? (
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="destructive" disabled={busy} onClick={() => remove(u)} className="rounded-full h-8 px-3 text-xs">
                          <Check className="w-3.5 h-3.5 mr-1" /> Delete
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmId(null)} className="rounded-full h-8 px-3 text-xs">
                          <X className="w-3.5 h-3.5 mr-1" /> Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || isMe}
                        onClick={() => setConfirmId(u.id)}
                        aria-label={`Delete ${name}`}
                        title={isMe ? 'You cannot delete your own account' : 'Delete user'}
                        className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20 text-sm text-amber-800 dark:text-amber-300">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <p>Role changes and deletions save at once. You cannot change your own role or delete your own account.</p>
      </div>
    </PatientShell>
  );
};

export default AdminUsersPage;
