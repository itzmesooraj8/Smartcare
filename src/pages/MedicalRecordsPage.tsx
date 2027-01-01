import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useEncryption } from "@/hooks/useEncryption";
import apiFetch from "@/lib/api";
import PatientShell from "@/components/layout/PatientShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Loader2, FileText, ShieldCheck, Key, Shield, Unlock, Search, Lock, RefreshCw } from "lucide-react";
import CreateMedicalRecord from "@/components/CreateMedicalRecord";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface EncryptedBlob {
  cipher_text: string;
  iv: string;
}

interface MedicalRecord {
  id: string;
  visit_type: string;
  created_at: string;
  chief_complaint: EncryptedBlob;
  diagnosis: EncryptedBlob;
  notes?: EncryptedBlob;
}

export default function MedicalRecordsPage() {
  const { masterKey, updateMasterKey } = useAuth();
  const { decryptData, generateMasterKey, wrapMasterKey } = useEncryption();
  const { toast } = useToast();

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [decryptedCache, setDecryptedCache] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Setup state
  const [showSetup, setShowSetup] = useState(false);
  const [password, setPassword] = useState("");
  const [isSettingUp, setIsSettingUp] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiFetch({ url: "/medical-records", method: "GET" });
      const list = res?.data ?? res ?? [];
      setRecords(Array.isArray(list) ? list : []);
    } catch {
      // auth or network issue
    } finally {
      setLoading(false);
    }
  }, []);

  // 1. Fetch encrypted blobs
  useEffect(() => { void loadRecords(); }, [loadRecords]);

  // 2. Decrypt client-side with the master key
  useEffect(() => {
    if (!masterKey || records.length === 0) return;
    let cancelled = false;

    const decryptAll = async () => {
      const newCache: Record<string, any> = {};
      for (const record of records) {
        if (decryptedCache[record.id]) continue;
        try {
          const complaint = record.chief_complaint?.cipher_text
            ? await decryptData({ cipher_text: record.chief_complaint.cipher_text, iv: record.chief_complaint.iv }, masterKey)
            : "";
          const diagnosis = record.diagnosis?.cipher_text
            ? await decryptData({ cipher_text: record.diagnosis.cipher_text, iv: record.diagnosis.iv }, masterKey)
            : "";
          let notes = "";
          if (record.notes?.cipher_text) {
            notes = await decryptData({ cipher_text: record.notes.cipher_text, iv: record.notes.iv }, masterKey);
          }
          newCache[record.id] = { complaint, diagnosis, notes };
        } catch (e) {
          console.error(`Failed to decrypt record ${record.id}`, e);
          newCache[record.id] = { complaint: "Decryption error", diagnosis: "Key mismatch" };
        }
      }
      if (!cancelled) setDecryptedCache((prev) => ({ ...prev, ...newCache }));
    };

    void decryptAll();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records, masterKey, decryptData]);

  const handleSetupVault = async () => {
    if (!password) {
      toast({ title: "Password required", description: "Enter your login password to secure your vault.", variant: "destructive" });
      return;
    }
    setIsSettingUp(true);
    try {
      const newKey = await generateMasterKey();
      const wrapped = await wrapMasterKey(newKey, password);
      await apiFetch({
        url: "/vault/key",
        method: "POST",
        data: {
          encrypted_master_key: wrapped.cipher_text,
          key_encryption_iv: wrapped.iv,
          key_derivation_salt: wrapped.salt,
        },
      });
      updateMasterKey(newKey);
      toast({ title: "Vault initialized", description: "Your secure medical vault is now active." });
      setShowSetup(false);
      setPassword("");
    } catch (error: any) {
      console.error("Vault setup failed", error);
      toast({
        title: "Setup failed",
        description: error?.response?.data?.detail || "Could not initialize vault. Check your password.",
        variant: "destructive",
      });
    } finally {
      setIsSettingUp(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const d = decryptedCache[r.id] || {};
      return String(r.visit_type || "").toLowerCase().includes(q)
        || String(d.complaint || "").toLowerCase().includes(q)
        || String(d.diagnosis || "").toLowerCase().includes(q);
    });
  }, [records, decryptedCache, search]);

  // --- Locked view ---
  if (!masterKey) {
    return (
      <PatientShell title="Medical records" subtitle="Your private, encrypted health history." wide>
        <div className="flex justify-center py-6">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
            <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 shadow-xl">
              <div className="h-36 bg-gradient-to-br from-indigo-600 to-violet-700 flex flex-col items-center justify-center relative overflow-hidden text-white">
                <Shield className="w-12 h-12 mb-2 drop-shadow-xl" strokeWidth={1.5} />
                <span className="text-xs font-semibold uppercase tracking-widest text-indigo-100">Patient vault</span>
              </div>

              <div className="p-7 sm:p-8 text-center space-y-5">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Vault not set up yet</h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-2">
                    Create your private encryption key to store and read medical records securely.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-left flex gap-3">
                  <Key className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                    <p className="font-medium text-slate-900 dark:text-white">Encrypted on your device</p>
                    <p>Records are locked with a key that only you hold. We never see your data.</p>
                  </div>
                </div>

                <Button size="lg" onClick={() => setShowSetup(true)} className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25">
                  <Lock className="w-4 h-4 mr-2" /> Set up secure vault
                </Button>
              </div>
            </div>
          </motion.div>
        </div>

        <Dialog open={showSetup} onOpenChange={setShowSetup}>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle>Secure vault setup</DialogTitle>
              <DialogDescription>
                Enter your current password to encrypt your new master key. We do not store your password.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <label className="text-sm font-medium">Current password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSetup(false)} className="rounded-xl">Cancel</Button>
              <Button onClick={handleSetupVault} disabled={isSettingUp} className="rounded-xl bg-indigo-600 hover:bg-indigo-700">
                {isSettingUp ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Unlock className="w-4 h-4 mr-2" />}
                Initialize vault
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PatientShell>
    );
  }

  // --- Main vault view ---
  return (
    <PatientShell
      title="Medical records"
      subtitle="Private records, encrypted on your device."
      wide
      actions={
        <>
          <Badge variant="outline" className="h-10 px-4 rounded-full border-emerald-600/30 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10 gap-2">
            <ShieldCheck className="w-4 h-4" /> End-to-end encrypted
          </Badge>
          <Button variant="outline" size="sm" onClick={() => void loadRecords()} className="rounded-full">
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* New record form */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="xl:col-span-1 xl:sticky xl:top-8">
          <CreateMedicalRecord patientId="" onCreated={() => void loadRecords()} />
        </motion.div>

        {/* History */}
        <div className="xl:col-span-2 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              History <span className="text-slate-400 font-normal text-base">({records.length})</span>
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search records..."
                className="pl-10 rounded-full border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/70"
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <AnimatePresence>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-56 rounded-3xl bg-slate-100 dark:bg-zinc-800/50 animate-pulse" />
                ))
              ) : filtered.length === 0 ? (
                <div className="md:col-span-2 py-16 text-center bg-white/60 dark:bg-white/5 rounded-3xl border border-dashed border-slate-300 dark:border-white/10">
                  <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-7 h-7" />
                  </div>
                  <p className="text-slate-500">{records.length === 0 ? "No secure records yet. Add your first one with the form." : "No records match your search."}</p>
                </div>
              ) : (
                filtered.map((record, i) => {
                  const d = decryptedCache[record.id];
                  return (
                    <motion.div
                      key={record.id}
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Card className="hover:shadow-lg transition-all duration-300 border-slate-200/70 dark:border-white/10 bg-white dark:bg-zinc-900/80 rounded-3xl overflow-hidden h-full flex flex-col group">
                        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-white/5 dark:to-transparent border-b border-slate-100 dark:border-white/5">
                          <CardTitle className="text-base font-bold flex items-center gap-2.5 text-slate-800 dark:text-slate-100 min-w-0">
                            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <span className="truncate">{record.visit_type}</span>
                          </CardTitle>
                          <Badge variant="secondary" className="font-normal bg-white dark:bg-black/40 shrink-0">
                            {new Date(record.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </Badge>
                        </CardHeader>
                        <CardContent className="pt-5 space-y-4 flex-1 relative">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Chief complaint</label>
                            <p className="text-slate-900 dark:text-white font-medium leading-snug break-words">
                              {d?.complaint || <span className="flex items-center gap-2 text-indigo-500 animate-pulse text-sm"><Unlock className="w-3.5 h-3.5" /> Decrypting...</span>}
                            </p>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Diagnosis</label>
                            <div className="p-3 bg-slate-50 dark:bg-black/20 rounded-xl text-sm text-slate-700 dark:text-slate-300 border border-slate-100 dark:border-white/5 min-h-[3rem] break-words">
                              {d?.diagnosis || "..."}
                            </div>
                          </div>
                          {d?.notes && (
                            <div className="pt-3 border-t border-slate-100 dark:border-white/5">
                              <p className="text-xs text-slate-500 italic">"{d.notes}"</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PatientShell>
  );
}
