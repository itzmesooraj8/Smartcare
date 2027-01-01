import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import PatientShell from '@/components/layout/PatientShell';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Star, MapPin, Clock, Mail, Stethoscope, Award, GraduationCap, Languages,
  ShieldCheck, Edit3, X, Check, Phone, Calendar, Camera, BadgeCheck, UserX,
} from 'lucide-react';

async function resizeToSquare(file: File, size = 512): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = URL.createObjectURL(file);
  });
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const side = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.92);
}

const toList = (v: any): string[] => {
  if (Array.isArray(v)) return v.filter(Boolean).map(String);
  if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

const listToText = (v: any) => toList(v).join(', ');

type EditState = {
  name: string;
  specialty: string;
  experience: string;
  location: string;
  education: string;
  email: string;
  about: string;
  specializations: string;
  certifications: string;
  languages: string;
  insuranceAccepted: string;
};

const DoctorProfilePage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditState | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setMissing(false);
      setDoctor(null);
      try {
        const res: any = await api.get(`/doctors/${encodeURIComponent(String(id))}`);
        const data = res?.data;
        if (mounted) {
          if (!data || typeof data !== 'object' || Array.isArray(data) || !(data.name || data.full_name)) {
            setMissing(true);
          } else {
            setDoctor(data);
          }
        }
      } catch {
        if (mounted) setMissing(true);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  const canEdit = useMemo(() => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user.role === 'doctor' && String(user.id) === String(id);
  }, [user, id]);

  const backTo = user?.role === 'admin' ? '/admin/doctors' : user?.role === 'doctor' ? '/doctor/dashboard' : '/doctors';
  const backLabel = user?.role === 'admin' ? 'Back to staff' : user?.role === 'doctor' ? 'Back to dashboard' : 'All doctors';

  const name = doctor?.full_name || doctor?.name || 'Doctor';
  const spec = doctor?.specialty || doctor?.specialization || 'General';
  const photo = doctor?.avatar || doctor?.image;
  const experience = typeof doctor?.experience === 'number' ? `${doctor.experience} years` : doctor?.experience;
  const specializations = toList(doctor?.specializations);
  const certifications = toList(doctor?.certifications);
  const languages = toList(doctor?.languages);
  const insurance = toList(doctor?.insuranceAccepted);
  const about = doctor?.about || doctor?.bio;

  const startEdit = () => {
    setForm({
      name,
      specialty: spec,
      experience: experience || '',
      location: doctor?.location || '',
      education: doctor?.education || '',
      email: doctor?.email || '',
      about,
      specializations: listToText(doctor?.specializations),
      certifications: listToText(doctor?.certifications),
      languages: listToText(doctor?.languages),
      insuranceAccepted: listToText(doctor?.insuranceAccepted),
    });
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setForm(null);
  };

  const saveEdit = async () => {
    if (!form) return;
    if (!form.name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        full_name: form.name.trim(),
        specialty: form.specialty.trim(),
        specialization: form.specialty.trim(),
        experience: form.experience.trim(),
        location: form.location.trim(),
        education: form.education.trim(),
        email: form.email.trim(),
        about: form.about.trim(),
        specializations: toList(form.specializations),
        certifications: toList(form.certifications),
        languages: toList(form.languages),
        insuranceAccepted: toList(form.insuranceAccepted),
      };
      const res: any = await api.patch(`/doctors/${encodeURIComponent(String(id))}`, payload);
      const updated = { ...doctor, ...payload, ...(res?.data && typeof res.data === 'object' ? res.data : {}) };
      setDoctor(updated);
      setEditing(false);
      setForm(null);
      toast({ title: 'Saved', description: 'Doctor profile updated.' });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.response?.data?.detail || e?.message || 'Unable to save', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const onPhotoPicked = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await resizeToSquare(file);
      const res: any = await api.patch(`/doctors/${encodeURIComponent(String(id))}`, { image: dataUrl, avatar: dataUrl });
      const updated = { ...doctor, ...(res?.data && typeof res.data === 'object' ? res.data : {}), image: dataUrl, avatar: dataUrl };
      setDoctor(updated);
      toast({ title: 'Photo updated', description: 'The profile photo was saved.' });
    } catch (e: any) {
      toast({ title: 'Upload failed', description: e?.message || 'Unable to save the photo', variant: 'destructive' });
    }
  };

  const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';
  const field = 'h-11 rounded-xl bg-white dark:bg-zinc-950/40';
  const set = (key: keyof EditState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => (f ? { ...f, [key]: e.target.value } : f));

  if (loading) {
    return (
      <PatientShell title="Doctor profile" backTo={backTo} backLabel={backLabel}>
        <div className="h-64 rounded-3xl bg-slate-200/70 dark:bg-zinc-800 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-56 rounded-3xl bg-slate-200/70 dark:bg-zinc-800 animate-pulse" />
          <div className="h-56 rounded-3xl bg-slate-200/70 dark:bg-zinc-800 animate-pulse" />
        </div>
      </PatientShell>
    );
  }

  if (missing || !doctor) {
    return (
      <PatientShell title="Doctor profile" backTo={backTo} backLabel={backLabel}>
        <div className={`${card} p-10 text-center`}>
          <UserX className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Profile not found</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">This doctor profile does not exist or was removed.</p>
          <Link to={backTo} className="inline-block mt-5">
            <Button variant="outline" className="rounded-full">{backLabel}</Button>
          </Link>
        </div>
      </PatientShell>
    );
  }

  return (
    <PatientShell
      title={name}
      subtitle={`${spec}${doctor.location ? ` · ${doctor.location}` : ''}`}
      backTo={backTo}
      backLabel={backLabel}
      wide
      actions={
        <>
          {canEdit && !editing && (
            <Button variant="outline" onClick={startEdit} className="rounded-full h-11">
              <Edit3 className="w-4 h-4 mr-2" /> Edit profile
            </Button>
          )}
          {user?.role === 'patient' && (
            <Link to="/book-appointment">
              <Button className="rounded-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700">
                <Calendar className="w-4 h-4 mr-2" /> Book appointment
              </Button>
            </Link>
          )}
        </>
      }
    >
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={`${card} p-6 lg:p-8`}
      >
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="relative shrink-0">
            {photo ? (
              <img src={photo} alt={`${name} photo`} className="w-28 h-28 rounded-3xl object-cover ring-4 ring-indigo-100 dark:ring-indigo-500/20" />
            ) : (
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center ring-4 ring-indigo-100 dark:ring-indigo-500/20">
                <Stethoscope className="w-11 h-11" />
              </div>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change profile photo"
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 shadow flex items-center justify-center text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void onPhotoPicked(f); e.currentTarget.value = ''; }}
                />
              </>
            )}
          </div>

          <div className="flex-1 min-w-0 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 justify-center md:justify-start">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{name}</h2>
              <span className="inline-flex items-center gap-1 self-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <BadgeCheck className="w-3.5 h-3.5" /> {spec}
              </span>
            </div>
            <div className="flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 mt-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <b className="text-slate-900 dark:text-white">{doctor.rating ?? '—'}</b>
                <span className="text-slate-400">({doctor.reviewCount ?? 0} reviews)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-500" /> {experience || 'Experience not set'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-indigo-500" /> {doctor.location || 'Clinic not set'}
              </span>
              {doctor.email && (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Mail className="w-4 h-4 text-indigo-500 shrink-0" /> <span className="truncate">{doctor.email}</span>
                </span>
              )}
            </div>
            {!editing && (
              <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-5">
                {doctor.email && (
                  <a href={`mailto:${doctor.email}`}>
                    <Button variant="outline" className="rounded-full h-10">
                      <Phone className="w-4 h-4 mr-2" /> Contact office
                    </Button>
                  </a>
                )}
                {doctor.location && (
                  <span className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-sm text-slate-600 dark:text-slate-300">
                    <MapPin className="w-4 h-4 text-indigo-500" /> {doctor.location}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Stat strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
          {[
            { label: 'Rating', value: doctor.rating ?? '—', icon: Star },
            { label: 'Reviews', value: doctor.reviewCount ?? 0, icon: Award },
            { label: 'Experience', value: experience || '—', icon: Clock },
            { label: 'Specializations', value: specializations.length, icon: BadgeCheck },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl bg-slate-50/70 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 px-4 py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                <div className="font-semibold text-slate-900 dark:text-white truncate">{value}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      {editing && form ? (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`${card} p-6 lg:p-8 space-y-5`}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Edit profile</h3>
            <button onClick={cancelEdit} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Close editor">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="doc-name">Full name</Label>
              <Input id="doc-name" value={form.name} onChange={set('name')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-specialty">Specialty</Label>
              <Input id="doc-specialty" value={form.specialty} onChange={set('specialty')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-exp">Experience</Label>
              <Input id="doc-exp" value={form.experience} onChange={set('experience')} placeholder="e.g. 15+ years" className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-loc">Clinic / location</Label>
              <Input id="doc-loc" value={form.location} onChange={set('location')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-edu">Education</Label>
              <Input id="doc-edu" value={form.education} onChange={set('education')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-email">Email</Label>
              <Input id="doc-email" type="email" value={form.email} onChange={set('email')} className={field} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="doc-about">About</Label>
              <textarea
                id="doc-about"
                value={form.about}
                onChange={set('about')}
                rows={5}
                maxLength={600}
                className="w-full rounded-xl bg-white dark:bg-zinc-950/40 border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <div className="text-xs text-slate-400 text-right">{form.about.length}/600</div>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="doc-specs">Specializations (comma separated)</Label>
              <Input id="doc-specs" value={form.specializations} onChange={set('specializations')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-cert">Certifications (comma separated)</Label>
              <Input id="doc-cert" value={form.certifications} onChange={set('certifications')} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-lang">Languages (comma separated)</Label>
              <Input id="doc-lang" value={form.languages} onChange={set('languages')} className={field} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="doc-ins">Insurance accepted (comma separated)</Label>
              <Input id="doc-ins" value={form.insuranceAccepted} onChange={set('insuranceAccepted')} className={field} />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="outline" onClick={cancelEdit} className="rounded-full h-11" disabled={saving}>Cancel</Button>
            <Button
              onClick={() => void saveEdit()}
              disabled={saving}
              className="rounded-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
            >
              {saving ? 'Saving…' : (<><Check className="w-4 h-4 mr-2" /> Save changes</>)}
            </Button>
          </div>
        </motion.section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className={`${card} p-6`}>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">About</h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {about || 'No description has been added for this doctor yet.'}
              </p>
            </section>

            <section className={`${card} p-6`}>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">Specializations</h3>
              {specializations.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {specializations.map((s) => (
                    <span key={s} className="px-3 py-1 rounded-full text-sm font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No specializations listed.</p>
              )}
            </section>

            <section className={`${card} p-6`}>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Award className="w-5 h-5 text-violet-500" /> Certifications
              </h3>
              {certifications.length > 0 ? (
                <ul className="space-y-2">
                  {certifications.map((c) => (
                    <li key={c} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" /> {c}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No certifications listed.</p>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className={`${card} p-6 space-y-4`}>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Quick info</h3>
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Education</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">{doctor.education || 'Not set'}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Languages className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Languages</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">{languages.length ? languages.join(', ') : 'Not set'}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Experience</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">{experience || 'Not set'}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs uppercase tracking-wide text-slate-400">Email</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200 break-all">{doctor.email || 'Not set'}</div>
                </div>
              </div>
            </section>

            <section className={`${card} p-6`}>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">Insurance accepted</h3>
              {insurance.length > 0 ? (
                <ul className="space-y-2">
                  {insurance.map((i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" /> {i}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No insurance plans listed.</p>
              )}
            </section>

            <section className="rounded-3xl p-6 bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 text-white shadow-lg shadow-indigo-500/20">
              <h3 className="font-semibold text-lg">Need to reach this doctor?</h3>
              <p className="text-sm text-indigo-100 mt-1">Send a message from your portal and the clinic will reply.</p>
              <Link to={user?.role === 'admin' ? '/admin/appointments' : user?.role === 'doctor' ? '/doctor/messages' : '/messages'} className="inline-block mt-4">
                <Button className="rounded-full bg-white text-indigo-700 hover:bg-indigo-50 h-10">
                  {user?.role === 'admin' ? 'Open appointments' : 'Open messages'}
                </Button>
              </Link>
            </section>
          </div>
        </div>
      )}
    </PatientShell>
  );
};

export default DoctorProfilePage;
