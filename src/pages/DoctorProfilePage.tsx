import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import PatientShell from '@/components/layout/PatientShell';
import MiniNavbar from '@/components/ui/mini-navbar';
import Footer from '@/components/layout/Footer';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Star, MapPin, Clock, Mail, Stethoscope, Award, Calendar, Camera, BadgeCheck, UserX, Edit3, Info, Video,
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

const card = 'bg-white dark:bg-zinc-900/70 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm';

export default function DoctorProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = () => {
    setLoading(true);
    setMissing(false);
    api.get(`/doctors/${encodeURIComponent(String(id))}`)
      .then((res: any) => {
        const data = res?.data;
        if (!data || typeof data !== 'object' || Array.isArray(data) || !(data.name || data.full_name)) setMissing(true);
        else setDoctor(data);
      })
      .catch(() => setMissing(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  const canEdit = useMemo(() => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user.role === 'doctor' && String(user.id) === String(id);
  }, [user, id]);

  const isGuest = !user;
  const backTo = user?.role === 'admin' ? '/admin/doctors' : user?.role === 'doctor' ? '/doctor/dashboard' : '/doctors';
  const backLabel = user?.role === 'admin' ? 'Back to staff' : user?.role === 'doctor' ? 'Back to dashboard' : 'All doctors';

  const name = doctor?.full_name || doctor?.name || 'Doctor';
  const spec = doctor?.specialty || doctor?.specialization || 'General';
  const photo = doctor?.avatar || doctor?.image;
  const experience = typeof doctor?.experience === 'number' ? `${doctor.experience} years` : doctor?.experience;
  const specializations = toList(doctor?.specializations);

  const startEdit = () => {
    setForm({
      name,
      specialty: spec,
      experience: experience || '',
      location: doctor?.location || '',
      about: doctor?.about || doctor?.bio || '',
      specializations: toList(doctor?.specializations).join(', '),
      consultationMinutes: doctor?.consultationMinutes || 30,
      visitMode: doctor?.visitMode || 'Video and in person',
      availabilityNote: doctor?.availabilityNote || '',
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!form || saving) return;
    if (!String(form.name || '').trim()) { toast({ title: 'Name is required', variant: 'destructive' } as any); return; }
    setSaving(true);
    try {
      const payload: any = {
        name: String(form.name).trim(),
        full_name: String(form.name).trim(),
        specialty: String(form.specialty).trim(),
        specialization: String(form.specialty).trim(),
        experience: String(form.experience).trim(),
        location: String(form.location).trim(),
        about: String(form.about).trim(),
        bio: String(form.about).trim(),
        specializations: toList(form.specializations),
        consultationMinutes: Number(form.consultationMinutes) || 30,
        visitMode: form.visitMode,
        availabilityNote: String(form.availabilityNote).trim(),
      };
      const res: any = await api.patch(`/doctors/${encodeURIComponent(String(id))}`, payload);
      setDoctor({ ...doctor, ...payload, ...(res?.data || {}) });
      setEditing(false);
      toast({ title: 'Saved', description: 'Doctor profile and availability saved in this browser.' });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.response?.data?.detail || 'Unable to save', variant: 'destructive' } as any);
    } finally {
      setSaving(false);
    }
  };

  const onPhotoPicked = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await resizeToSquare(file);
      const res: any = await api.patch(`/doctors/${encodeURIComponent(String(id))}`, { image: dataUrl, avatar: dataUrl });
      setDoctor({ ...doctor, ...(res?.data || {}), image: dataUrl, avatar: dataUrl });
      toast({ title: 'Photo updated', description: 'The sample profile photo was saved.' });
    } catch {
      toast({ title: 'Upload failed', description: 'Unable to save the photo.', variant: 'destructive' } as any);
    }
  };

  const body = (
    <>
      {loading ? (
        <div className="space-y-6">
          <div className="h-64 rounded-3xl bg-slate-200/70 dark:bg-zinc-800 animate-pulse" />
          <div className="h-56 rounded-3xl bg-slate-200/70 dark:bg-zinc-800 animate-pulse" />
        </div>
      ) : missing || !doctor ? (
        <div className={`${card} p-10 text-center`}>
          <UserX className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Profile not found</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">This sample doctor profile does not exist.</p>
          <Link to={backTo} className="inline-block mt-5"><Button variant="outline" className="rounded-full">{backLabel}</Button></Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/20 p-4 text-sm text-blue-900 dark:text-blue-200">
            <Info className="w-4 h-4 mt-0.5 shrink-0" />
            <p>Sample profile: this clinician is fictional. Ratings, reviews, experience and credentials are sample values and are not verified.</p>
          </div>

          <section className={`${card} p-6 lg:p-8`}>
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <div className="relative shrink-0">
                {photo ? (
                  <img src={photo} alt={`${name} sample photo`} className="w-28 h-28 rounded-3xl object-cover ring-4 ring-blue-100 dark:ring-blue-500/20" />
                ) : (
                  <div className="w-28 h-28 rounded-3xl bg-blue-100 text-blue-600 flex items-center justify-center"><Stethoscope className="w-11 h-11" /></div>
                )}
                {canEdit && (
                  <>
                    <button type="button" onClick={() => fileRef.current?.click()} aria-label="Change profile photo"
                      className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 shadow flex items-center justify-center text-blue-600 hover:bg-blue-50">
                      <Camera className="w-4 h-4" />
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) void onPhotoPicked(f); e.currentTarget.value = ''; }} />
                  </>
                )}
              </div>

              <div className="flex-1 min-w-0 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 justify-center md:justify-start">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{name}</h2>
                  <span className="inline-flex items-center gap-1 self-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    <BadgeCheck className="w-3.5 h-3.5" /> {spec}
                  </span>
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 mt-3 text-sm text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5" title="Sample rating">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <b className="text-slate-900 dark:text-white">{doctor.rating ?? '—'}</b>
                    <span className="text-slate-400">({doctor.reviewCount ?? 0} sample reviews)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-blue-500" /> {experience || 'Experience not set'}</span>
                  <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-blue-500" /> {doctor.location || 'Clinic not set'}</span>
                  {doctor.email && <span className="inline-flex items-center gap-1.5 min-w-0"><Mail className="w-4 h-4 text-blue-500 shrink-0" /> <span className="truncate">{doctor.email}</span></span>}
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-5">
                  {user?.role === 'patient' && (
                    <Link to={`/book-appointment?doctor=${doctor.id}`}>
                      <Button className="rounded-full h-10 bg-blue-600 hover:bg-blue-700"><Calendar className="w-4 h-4 mr-2" /> Book appointment</Button>
                    </Link>
                  )}
                  {isGuest && (
                    <Link to="/login">
                      <Button className="rounded-full h-10 bg-blue-600 hover:bg-blue-700"><Calendar className="w-4 h-4 mr-2" /> Sign in to book</Button>
                    </Link>
                  )}
                  {canEdit && !editing && (
                    <Button variant="outline" onClick={startEdit} className="rounded-full h-10"><Edit3 className="w-4 h-4 mr-2" /> Edit profile & availability</Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
              {[
                { label: 'Sample rating', value: doctor.rating ?? '—', icon: Star },
                { label: 'Sample reviews', value: doctor.reviewCount ?? 0, icon: Award },
                { label: 'Experience (sample)', value: experience || '—', icon: Clock },
                { label: 'Visit type', value: doctor.visitMode || 'Video and in person', icon: Video },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-2xl bg-slate-50/70 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></div>
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {editing && form ? (
            <section className={`${card} p-6 space-y-4`}>
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Edit profile & availability</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><Label htmlFor="doc-name">Name</Label><Input id="doc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div><Label htmlFor="doc-spec">Specialty</Label><Input id="doc-spec" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div><Label htmlFor="doc-exp">Experience (sample text)</Label><Input id="doc-exp" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div><Label htmlFor="doc-loc">Clinic (sample)</Label><Input id="doc-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div><Label htmlFor="doc-mins">Slot length (minutes)</Label><Input id="doc-mins" type="number" min={15} max={60} step={15} value={form.consultationMinutes} onChange={(e) => setForm({ ...form, consultationMinutes: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div>
                  <Label htmlFor="doc-mode">Visit type offered</Label>
                  <select id="doc-mode" value={form.visitMode} onChange={(e) => setForm({ ...form, visitMode: e.target.value })}
                    className="mt-1 h-11 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 px-3 text-sm">
                    <option value="Video and in person">Video and in person</option>
                    <option value="In person">In person only</option>
                    <option value="Video">Video only</option>
                  </select>
                </div>
                <div className="sm:col-span-2"><Label htmlFor="doc-focus">Focus areas (comma separated sample text)</Label><Input id="doc-focus" value={form.specializations} onChange={(e) => setForm({ ...form, specializations: e.target.value })} className="mt-1 h-11 rounded-xl" /></div>
                <div className="sm:col-span-2"><Label htmlFor="doc-avail">Availability note (shown to patients)</Label><Textarea id="doc-avail" rows={2} value={form.availabilityNote} onChange={(e) => setForm({ ...form, availabilityNote: e.target.value })} className="mt-1 rounded-xl resize-none" /></div>
                <div className="sm:col-span-2"><Label htmlFor="doc-about">About (sample)</Label><Textarea id="doc-about" rows={3} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className="mt-1 rounded-xl resize-none" /></div>
              </div>
              <p className="text-xs text-slate-500">Open slots use the fixed sample schedule: Monday to Friday, 9:00 AM to 4:00 PM local time. Edit the note to tell patients about your sample hours.</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void saveEdit()} disabled={saving} className="rounded-full bg-blue-600 hover:bg-blue-700">{saving ? 'Saving...' : 'Save changes'}</Button>
                <Button variant="outline" onClick={() => { setEditing(false); setForm(null); }} disabled={saving} className="rounded-full">Cancel</Button>
              </div>
            </section>
          ) : (
            <>
              <section className={`${card} p-6 space-y-3`}>
                <h3 className="font-semibold text-lg text-slate-900 dark:text-white">About (sample)</h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{doctor.about || doctor.bio || 'Sample profile text.'}</p>
                {specializations.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {specializations.map((s) => <span key={s} className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">{s}</span>)}
                  </div>
                )}
              </section>
              <section className={`${card} p-6 space-y-2`}>
                <h3 className="font-semibold text-lg text-slate-900 dark:text-white">Sample availability</h3>
                <p className="text-slate-600 dark:text-slate-300">{doctor.availabilityNote || 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Each sample slot is {doctor.consultationMinutes || 30} minutes. Closed on weekends. Booked slots show as unavailable.</p>
              </section>
            </>
          )}
        </div>
      )}
    </>
  );

  if (isGuest) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <MiniNavbar />
        <main className="flex-grow container mx-auto px-4 pt-32 pb-16 max-w-5xl">
          <Link to="/doctors" className="text-sm text-muted-foreground hover:text-primary">← All sample doctors</Link>
          <h1 className="text-3xl md:text-4xl font-bold mt-3 mb-6 text-foreground">{loading ? 'Doctor profile' : name}</h1>
          {body}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <PatientShell title={loading ? 'Doctor profile' : name} subtitle={loading ? '' : `${spec}${doctor?.location ? ` · ${doctor.location}` : ''}`} backTo={backTo} backLabel={backLabel} wide>
      {body}
    </PatientShell>
  );
}
