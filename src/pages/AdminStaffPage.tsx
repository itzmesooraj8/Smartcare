import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Stethoscope, Star, MapPin, Clock, ChevronRight, Mail } from 'lucide-react';

type Staff = {
  id: any;
  name?: string;
  full_name?: string;
  email?: string;
  specialization?: string;
  specialty?: string;
  rating?: number;
  reviewCount?: number;
  experience?: string;
  location?: string;
  avatar?: string;
  image?: string;
};

const AdminStaffPage = () => {
  const [loading, setLoading] = React.useState(true);
  const [doctors, setDoctors] = React.useState<Staff[]>([]);
  const [query, setQuery] = React.useState('');
  const [specialty, setSpecialty] = React.useState('All');

  React.useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.get('/doctors');
        setDoctors(Array.isArray(res.data) ? res.data : []);
      } catch {
        setDoctors([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const specialties = ['All', ...Array.from(new Set(doctors.map((d) => d.specialty || d.specialization || 'General')))];
  const q = query.trim().toLowerCase();
  const visible = doctors
    .filter((d) => specialty === 'All' || (d.specialty || d.specialization || 'General') === specialty)
    .filter((d) => !q
      || (d.full_name || d.name || '').toLowerCase().includes(q)
      || (d.specialty || d.specialization || '').toLowerCase().includes(q)
      || (d.location || '').toLowerCase().includes(q)
      || (d.email || '').toLowerCase().includes(q));

  return (
    <PatientShell
      wide
      title="Staff"
      subtitle="Doctors on the SmartCare roster, their clinics and ratings."
      actions={
        <div className="flex items-center gap-2 px-4 h-11 rounded-full bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
          <Stethoscope className="w-4 h-4 text-violet-500" /> {doctors.length} doctors
        </div>
      }
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, specialty or clinic"
            className="pl-10 h-11 rounded-xl bg-white dark:bg-zinc-900"
            aria-label="Search staff"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {specialties.map((s) => (
            <button
              key={s}
              onClick={() => setSpecialty(s)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                specialty === s
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-zinc-900 border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400/60'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500 bg-white dark:bg-zinc-900/70 rounded-3xl border border-slate-200/70 dark:border-white/10">Loading staff…</div>
      ) : visible.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-zinc-900/70 rounded-3xl border border-slate-200/70 dark:border-white/10">
          <Stethoscope className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No doctors match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visible.map((d, i) => {
            const name = d.full_name || d.name || 'Doctor';
            const spec = d.specialty || d.specialization || 'General';
            const photo = d.avatar || d.image;
            return (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.3) }}
                className="group bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm hover:shadow-md hover:border-indigo-400/50 transition-all p-6 flex flex-col"
              >
                <div className="flex items-start gap-4">
                  {photo ? (
                    <img src={photo} alt="" className="w-16 h-16 rounded-2xl object-cover shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-7 h-7" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white truncate">{name}</h3>
                    <span className="inline-flex mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                      {spec}
                    </span>
                    <div className="flex items-center gap-1.5 mt-2 text-sm text-slate-600 dark:text-slate-300">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="font-semibold text-slate-900 dark:text-white">{d.rating ?? '—'}</span>
                      <span className="text-xs text-slate-400">· {d.reviewCount ?? 0} reviews</span>
                    </div>
                  </div>
                </div>

                <dl className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-indigo-500 shrink-0" /> <span className="truncate">{d.location || 'Clinic not set'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-500 shrink-0" /> <span className="truncate">{d.experience || 'Experience not set'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-indigo-500 shrink-0" /> <span className="truncate">{d.email || 'Email not set'}</span>
                  </div>
                </dl>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
                  <Link to={`/doctors/${d.id}`}>
                    <Button variant="outline" className="w-full rounded-full group-hover:bg-indigo-50 group-hover:text-indigo-700 group-hover:border-indigo-300 dark:group-hover:bg-indigo-500/10 dark:group-hover:text-indigo-300">
                      View profile <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </PatientShell>
  );
};

export default AdminStaffPage;
