import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useEncryption } from '@/hooks/useEncryption';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { ChevronDown, FilePlus2, Lock, Loader2, ShieldCheck } from 'lucide-react';

const VISIT_TYPES = ['General Checkup', 'Follow-up', 'Lab Review', 'Urgent Visit'];

export default function CreateMedicalRecord({ patientId, onCreated }: { patientId: string; onCreated?: () => void }) {
  const { masterKey } = useAuth();
  const { encryptData } = useEncryption();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [visitType, setVisitType] = useState(VISIT_TYPES[0]);
  const [formData, setFormData] = useState({ chief_complaint: '', diagnosis: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!masterKey) {
      toast({ variant: 'destructive', title: 'Security error', description: 'Encryption vault is locked. Please log in again.' });
      return;
    }
    if (!formData.chief_complaint.trim() || !formData.diagnosis.trim()) {
      toast({ variant: 'destructive', title: 'Missing details', description: 'Add a complaint and a diagnosis.' });
      return;
    }

    setLoading(true);
    try {
      const encryptedComplaint = await encryptData(formData.chief_complaint, masterKey);
      const encryptedDiagnosis = await encryptData(formData.diagnosis, masterKey);

      await (apiFetch as any)('/medical-records', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: patientId,
          title: 'Visit',
          doctor_id: null,
          chief_complaint: encryptedComplaint,
          diagnosis: encryptedDiagnosis,
          visit_type: visitType,
        }),
      });

      toast({ title: 'Record saved', description: 'Your record was encrypted and stored.' });
      setFormData({ chief_complaint: '', diagnosis: '' });
      setOpen(false);
      onCreated?.();
    } catch (err) {
      console.error(err);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to save the record.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900/80 border border-slate-200/70 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 p-5 text-left hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          <FilePlus2 className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-white">New secure record</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Encrypted on your device before saving</p>
        </div>
        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="px-5 pb-5 pt-1 space-y-4 border-t border-slate-100 dark:border-white/5">
          <div className="space-y-2 pt-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Visit type</label>
            <div className="flex flex-wrap gap-2">
              {VISIT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setVisitType(t)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${visitType === t ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Chief complaint</label>
            <Input
              value={formData.chief_complaint}
              onChange={(e) => setFormData({ ...formData, chief_complaint: e.target.value })}
              placeholder="e.g. Severe migraine with aura..."
              required
              className="rounded-xl border-slate-200 dark:border-white/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Diagnosis / notes</label>
            <Textarea
              value={formData.diagnosis}
              onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
              placeholder="Clinical observations..."
              rows={4}
              required
              className="rounded-xl border-slate-200 dark:border-white/10 resize-none"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            Only you can read this record.
          </div>

          <Button type="submit" disabled={loading} className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 h-11">
            {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Encrypting & saving...</> : <><Lock className="w-4 h-4 mr-2" /> Save record securely</>}
          </Button>
        </form>
      )}
    </div>
  );
}
