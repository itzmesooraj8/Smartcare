/// <reference types="vite/client" />
// Local demo mode. Serves mock API responses from the browser so the demo
// accounts and pages work without a live backend.
// Disable with VITE_DEMO_MODE=false (a real VITE_API_URL is then used).
//
// All data is fictional and stored in this browser only (localStorage).
// It is NOT real authentication, security or medical data storage.
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';

const env = (import.meta as any).env || {};
export const DEMO_MODE = String(env.VITE_DEMO_MODE ?? '').toLowerCase() === 'true'
  || (String(env.VITE_DEMO_MODE ?? '').toLowerCase() !== 'false' && !env.VITE_API_URL);

const KEY_USERS = 'smartcare_demo_users';
const KEY_DOCTORS = 'smartcare_demo_doctors';
const KEY_APPOINTMENTS = 'smartcare_demo_appointments';
const KEY_RECORDS = 'smartcare_demo_records';
const KEY_MESSAGES = 'smartcare_demo_messages';
const KEY_SETTINGS = 'smartcare_admin_settings';
const KEY_VAULT = 'smartcare_demo_vault';
const TOKEN_PREFIX = 'demo-token-';
const DEMO_PASSWORD = 'DemoPass123!';
const LAST_LOGIN_KEY = 'smartcare_demo_last_login';

export const DEMO_ACCOUNTS = {
  patient: { email: 'demo.patient@smartcare.local', password: DEMO_PASSWORD, label: 'Demo Patient' },
  doctor: { email: 'demo.doctor@smartcare.local', password: DEMO_PASSWORD, label: 'Dr. Sarah Johnson' },
  admin: { email: 'demo.admin@smartcare.local', password: DEMO_PASSWORD, label: 'Demo Admin' },
} as const;

// One-way hash. Keeps entered demo passwords out of browser storage.
// This is NOT real cryptography and is only for the local demo.
function hashPassword(pw: string): string {
  let h = 2166136261;
  const s = `smartcare-demo::${pw}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (`00000000${(h >>> 0).toString(16)}`).slice(-8);
}

type Role = 'patient' | 'doctor' | 'admin';

type DemoUser = {
  id: string;
  email: string;
  password_hash?: string;
  password?: string; // legacy only; never written
  full_name: string;
  name: string;
  role: Role;
  created_at?: string;
  avatar?: string;
  _deleted?: boolean;
};

const DEFAULT_USERS: DemoUser[] = [
  { id: '1', email: 'demo.patient@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Demo Patient', name: 'Demo Patient', role: 'patient', created_at: '2024-01-15T10:00:00Z', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face' },
  { id: '2', email: 'demo.doctor@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Dr. Sarah Johnson', name: 'Dr. Sarah Johnson', role: 'doctor', created_at: '2024-01-10T09:00:00Z', avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face' },
  { id: '3', email: 'demo.admin@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Demo Admin', name: 'Demo Admin', role: 'admin', created_at: '2024-01-01T08:00:00Z' },
  { id: '4', email: 'sarah.jones@example.com', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Sarah Jones', name: 'Sarah Jones', role: 'patient', created_at: '2024-02-03T11:20:00Z' },
  { id: '5', email: 'john.doe@example.com', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'John Doe', name: 'John Doe', role: 'patient', created_at: '2024-02-18T14:05:00Z' },
  { id: '6', email: 'michael.chen@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Dr. Michael Chen', name: 'Dr. Michael Chen', role: 'doctor', created_at: '2024-01-12T09:30:00Z' },
  { id: '7', email: 'emily.rodriguez@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Dr. Emily Rodriguez', name: 'Dr. Emily Rodriguez', role: 'doctor', created_at: '2024-01-14T10:15:00Z' },
  { id: '8', email: 'james.wilson@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Dr. James Wilson', name: 'Dr. James Wilson', role: 'doctor', created_at: '2024-01-20T08:45:00Z' },
  { id: '9', email: 'lisa.park@smartcare.local', password_hash: hashPassword(DEMO_PASSWORD), full_name: 'Dr. Lisa Park', name: 'Dr. Lisa Park', role: 'doctor', created_at: '2024-01-25T13:00:00Z' },
];

const AV = {
  sarah: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face',
  michael: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&crop=face',
  emily: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&crop=face',
  james: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&h=300&fit=crop&crop=face',
  lisa: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=300&h=300&fit=crop&crop=face',
};

// Doctor ids match their user ids so one identity is shared across all roles.
// Every profile, rating, review count and credential below is fictional sample data.
const DEMO_DOCTORS: any[] = [
  { id: '2', name: 'Dr. Sarah Johnson', full_name: 'Dr. Sarah Johnson', email: 'demo.doctor@smartcare.local', specialization: 'Cardiology', specialty: 'Cardiology', avatar: AV.sarah, image: AV.sarah, bio: 'Sample cardiology profile for the SmartCare demo.', about: 'Sample profile: Dr. Sarah Johnson is a fictional cardiologist used to show the booking, consultation and record-sharing flows in this demo. She is not a real clinician.', rating: 4.9, reviewCount: 127, experience: '15+ years', location: 'Downtown Medical Center', education: 'Sample Medical School', certifications: ['Sample: Cardiology board'], specializations: ['Preventive cardiology', 'Heart rhythm checks'], languages: ['English', 'Spanish'], insuranceAccepted: ['Sample plan A', 'Sample plan B'], consultationMinutes: 30, visitMode: 'Video and in person', availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'verified' },
  { id: '6', name: 'Dr. Michael Chen', full_name: 'Dr. Michael Chen', email: 'michael.chen@smartcare.local', specialization: 'General Medicine', specialty: 'General Medicine', avatar: AV.michael, image: AV.michael, bio: 'Sample general medicine profile for the SmartCare demo.', about: 'Sample profile: Dr. Michael Chen is a fictional clinician used to show the booking and consultation flows in this demo.', rating: 4.8, reviewCount: 98, experience: '12+ years', location: 'Downtown Medical Center', education: 'Sample Medical School', certifications: ['Sample: General medicine board'], specializations: ['Check-ups', 'Follow-up visits'], languages: ['English', 'Mandarin'], insuranceAccepted: ['Sample plan A'], consultationMinutes: 30, visitMode: 'Video and in person', availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'verified' },
  { id: '7', name: 'Dr. Emily Rodriguez', full_name: 'Dr. Emily Rodriguez', email: 'emily.rodriguez@smartcare.local', specialization: 'Pediatrics', specialty: 'Pediatrics', avatar: AV.emily, image: AV.emily, bio: 'Sample pediatrics profile for the SmartCare demo.', about: 'Sample profile: Dr. Emily Rodriguez is a fictional pediatrician used to show the booking flows in this demo.', rating: 4.9, reviewCount: 143, experience: '10+ years', location: "Children's Health Center", education: 'Sample Medical School', certifications: ['Sample: Pediatrics board'], specializations: ['Child check-ups', 'Allergy review'], languages: ['English', 'Spanish'], insuranceAccepted: ['Sample plan A', 'Sample plan B'], consultationMinutes: 30, visitMode: 'Video and in person', availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'pending' },
  { id: '8', name: 'Dr. James Wilson', full_name: 'Dr. James Wilson', email: 'james.wilson@smartcare.local', specialization: 'Orthopedics', specialty: 'Orthopedics', avatar: AV.james, image: AV.james, bio: 'Sample orthopedics profile for the SmartCare demo.', about: 'Sample profile: Dr. James Wilson is a fictional orthopedic clinician used to show the booking flows in this demo.', rating: 4.7, reviewCount: 86, experience: '14+ years', location: 'Sports Medicine Clinic', education: 'Sample Medical School', certifications: ['Sample: Orthopedics board'], specializations: ['Joint health', 'Injury review'], languages: ['English'], insuranceAccepted: ['Sample plan A'], consultationMinutes: 30, visitMode: 'In person', availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'verified' },
  { id: '9', name: 'Dr. Lisa Park', full_name: 'Dr. Lisa Park', email: 'lisa.park@smartcare.local', specialization: 'Dermatology', specialty: 'Dermatology', avatar: AV.lisa, image: AV.lisa, bio: 'Sample dermatology profile for the SmartCare demo.', about: 'Sample profile: Dr. Lisa Park is a fictional dermatologist used to show the booking flows in this demo.', rating: 4.8, reviewCount: 74, experience: '9+ years', location: 'Dermatology Center', education: 'Sample Medical School', certifications: ['Sample: Dermatology board'], specializations: ['Skin checks', 'Skin health review'], languages: ['English', 'Korean'], insuranceAccepted: ['Sample plan B'], consultationMinutes: 30, visitMode: 'Video and in person', availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'pending' },
];

const DEFAULT_PATIENTS = [
  { id: '101', user_id: '1', name: 'Demo Patient', email: 'demo.patient@smartcare.local', date_of_birth: '1988-06-12', gender: 'Male', blood_group: 'O+', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face' },
  { id: '102', user_id: '4', name: 'Sarah Jones', email: 'sarah.jones@example.com', date_of_birth: '1992-03-04', gender: 'Female', blood_group: 'A+' },
  { id: '103', user_id: '5', name: 'John Doe', email: 'john.doe@example.com', date_of_birth: '1979-11-22', gender: 'Male', blood_group: 'B-' },
];

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function getUsers(): DemoUser[] {
  const stored = readJSON<DemoUser[]>(KEY_USERS, []);
  const merged: DemoUser[] = [];
  for (const d of DEFAULT_USERS) {
    const s = stored.find((u) => String(u.id) === String(d.id) || u.email.toLowerCase() === d.email.toLowerCase());
    if (s?._deleted) continue;
    const clean = s ? { ...s } : null;
    if (clean) delete clean.password;
    merged.push(clean ? { ...d, ...clean, password_hash: clean.password_hash || d.password_hash } : d);
  }
  for (const u of stored) {
    if (u._deleted) continue;
    if (u.password) {
      const migrated = { ...u, password_hash: hashPassword(u.password) };
      delete migrated.password;
      saveUser(migrated);
      merged.push(migrated);
      continue;
    }
    if (!merged.some((m) => m.email.toLowerCase() === u.email.toLowerCase())) merged.push(u);
  }
  return merged;
}

function saveUser(user: DemoUser) {
  const stored = readJSON<DemoUser[]>(KEY_USERS, []);
  const clean: DemoUser = { ...user };
  delete clean.password;
  const next = stored.filter((u) => String(u.id) !== String(clean.id) && u.email.toLowerCase() !== clean.email.toLowerCase());
  next.push(clean);
  writeJSON(KEY_USERS, next);
}

function getDoctors(): any[] {
  const stored = readJSON<any[]>(KEY_DOCTORS, []);
  const base = DEMO_DOCTORS.map((d) => ({ ...d, ...(stored.find((s) => String(s.id) === String(d.id)) || {}) }));
  for (const u of getUsers()) {
    if (u.role === 'doctor' && !base.some((d) => String(d.id) === String(u.id))) {
      base.push({
        id: u.id, name: u.full_name, full_name: u.full_name, email: u.email,
        specialization: 'General Medicine', specialty: 'General Medicine', avatar: u.avatar, image: u.avatar,
        bio: 'Sample doctor profile created in this demo.', about: 'Sample doctor profile created in this demo.',
        rating: 0, reviewCount: 0, experience: 'Sample', location: 'Sample Clinic',
        education: '', certifications: [], specializations: ['General consultation'], languages: ['English'], insuranceAccepted: [],
        consultationMinutes: 30, visitMode: 'Video and in person',
        availabilityNote: 'Sample schedule: Monday to Friday, 9:00 AM to 4:00 PM (local time).', verification: 'pending',
      });
    }
  }
  return base;
}

function saveDoctor(doctor: any) {
  const stored = readJSON<any[]>(KEY_DOCTORS, []);
  const next = stored.filter((d) => String(d.id) !== String(doctor.id));
  next.push(doctor);
  writeJSON(KEY_DOCTORS, next);
}

function at(daysFromNow: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function seedAppointments(): any[] {
  return [
    { id: 'a1', patient_id: '1', doctor_id: '2', appointment_time: at(2, 10, 0), reason: 'Follow-up consultation', type: 'in-person', service: 'General', status: 'confirmed', created_at: at(-3, 9, 0), history: [{ status: 'pending', at: at(-3, 9, 0), by: 'patient' }, { status: 'confirmed', at: at(-2, 9, 0), by: 'doctor' }] },
    { id: 'a2', patient_id: '1', doctor_id: '9', appointment_time: at(5, 14, 0), reason: 'Annual skin screening', type: 'video', service: 'Specialist', status: 'pending', created_at: at(-1, 15, 0), history: [{ status: 'pending', at: at(-1, 15, 0), by: 'patient' }] },
    { id: 'a3', patient_id: '4', doctor_id: '2', appointment_time: at(1, 9, 30), reason: 'Heart rhythm review', type: 'video', service: 'Specialist', status: 'pending', created_at: at(-1, 10, 0), history: [{ status: 'pending', at: at(-1, 10, 0), by: 'patient' }] },
    { id: 'a4', patient_id: '1', doctor_id: '2', appointment_time: at(-10, 9, 0), reason: 'Blood pressure check', type: 'in-person', service: 'General', status: 'completed', created_at: at(-14, 12, 0), history: [{ status: 'pending', at: at(-14, 12, 0), by: 'patient' }, { status: 'confirmed', at: at(-13, 9, 0), by: 'doctor' }, { status: 'completed', at: at(-10, 9, 45), by: 'doctor' }] },
    { id: 'a5', patient_id: '5', doctor_id: '6', appointment_time: at(3, 11, 0), reason: 'Knee pain assessment', type: 'in-person', service: 'General', status: 'confirmed', created_at: at(-2, 16, 0), history: [{ status: 'pending', at: at(-2, 16, 0), by: 'patient' }, { status: 'confirmed', at: at(-1, 9, 0), by: 'doctor' }] },
  ];
}

function seedRecords(): any[] {
  return [
    { id: 'r1', appointment_id: 'a4', patient_id: '1', doctor_id: '2', visit_type: 'Cardiology follow-up', concern: 'Sample concern: routine blood pressure review.', assessment: 'Sample assessment: readings were stable in this fictional scenario.', plan: 'Sample plan: keep tracking readings and attend the next visit.', follow_up: 'Follow-up in 3 months', status: 'signed', author: 'Dr. Sarah Johnson', signed_at: at(-10, 10, 0), created_at: at(-10, 9, 45) },
  ];
}

function seedMessages(): any[] {
  const now = Date.now();
  return [
    { id: 'm1', patientId: '1', doctorId: '2', senderRole: 'doctor', text: 'Hello! This is a sample conversation for the SmartCare demo.', ts: now - 1000 * 60 * 60 * 26, readByPatient: true, readByDoctor: true },
    { id: 'm2', patientId: '1', doctorId: '2', senderRole: 'patient', text: 'Thank you. I will review my sample summary today.', ts: now - 1000 * 60 * 60 * 25, readByPatient: true, readByDoctor: true },
    { id: 'm3', patientId: '1', doctorId: '2', senderRole: 'doctor', text: 'Great. Please bring your medicine list to the next visit.', ts: now - 1000 * 60 * 60 * 3, readByPatient: false, readByDoctor: true },
    { id: 'm4', patientId: '4', doctorId: '2', senderRole: 'patient', text: 'Hello doctor, can I move my appointment to next week?', ts: now - 1000 * 60 * 60 * 22, readByPatient: true, readByDoctor: false },
  ];
}

function getAppointments(): any[] { return readJSON<any[]>(KEY_APPOINTMENTS, seedAppointments()); }
function setAppointments(list: any[]) { writeJSON(KEY_APPOINTMENTS, list); }
function getRecords(): any[] { return readJSON<any[]>(KEY_RECORDS, seedRecords()); }
function setRecords(list: any[]) { writeJSON(KEY_RECORDS, list); }
function getMessages(): any[] { return readJSON<any[]>(KEY_MESSAGES, seedMessages()); }
function getAdminSettings(): { autoConfirm?: boolean } { return readJSON<{ autoConfirm?: boolean }>(KEY_SETTINGS, {}); }
function autoConfirmEnabled(): boolean { return getAdminSettings().autoConfirm === true; }

/** Clear all sample records, chats, bookings and settings. User accounts stay. */
export function resetDemoData() {
  [KEY_APPOINTMENTS, KEY_RECORDS, KEY_MESSAGES, KEY_DOCTORS, KEY_VAULT, KEY_SETTINGS, 'smartcare_patient_settings', 'smartcare_demo_threads', 'smartcare_doctor_threads'].forEach((k) => {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  });
}

function publicUser(u: DemoUser) {
  const copy: any = { ...u };
  delete copy.password;
  delete copy.password_hash;
  delete copy._deleted;
  return copy;
}

function userFromToken(token: string | undefined | null): DemoUser | null {
  if (!token) return null;
  const raw = token.replace(/^Bearer\s+/i, '');
  if (!raw.startsWith(TOKEN_PREFIX)) return null;
  const id = raw.slice(TOKEN_PREFIX.length);
  return getUsers().find((u) => u.id === id) || null;
}

type MockReply = { status?: number; data?: any };

const SLOT_VALUES = ['09:00', '09:30', '10:00', '11:00', '13:00', '14:00', '15:30', '16:00'];
const SLOT_LABELS: Record<string, string> = {
  '09:00': '9:00 AM', '09:30': '9:30 AM', '10:00': '10:00 AM', '11:00': '11:00 AM',
  '13:00': '1:00 PM', '14:00': '2:00 PM', '15:30': '3:30 PM', '16:00': '4:00 PM',
};
const DURATION_MIN = 30;

function slotDate(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

function hasClash(list: any[], doctorId: string, start: Date, excludeId?: string): boolean {
  const startMs = start.getTime();
  const endMs = startMs + DURATION_MIN * 60 * 1000;
  return list.some((a) => {
    if (String(a.id) === String(excludeId)) return false;
    if (String(a.doctor_id) !== String(doctorId)) return false;
    if (a.status === 'cancelled') return false;
    const t = new Date(a.appointment_time).getTime();
    if (!Number.isFinite(t)) return false;
    return t < endMs && t + DURATION_MIN * 60 * 1000 > startMs;
  });
}

function patientRecord(p: typeof DEFAULT_PATIENTS[number]) {
  const u = getUsers().find((x) => String(x.id) === String(p.user_id));
  return { ...p, name: u?.full_name || u?.name || p.name, email: u?.email || p.email };
}

function enrichAppointments(list: any[]) {
  const docs = getDoctors();
  const users = getUsers();
  return list.map((a) => {
    const doc = docs.find((d) => String(d.id) === String(a.doctor_id));
    const pu = users.find((u) => String(u.id) === String(a.patient_id));
    return {
      ...a,
      patient_name: pu?.full_name || pu?.name || 'Demo Patient',
      doctor_name: doc?.full_name || doc?.name || 'Doctor',
      specialty: doc?.specialty || doc?.specialization || '',
    };
  });
}

function buildNotifications(user: DemoUser) {
  const now = Date.now();
  const appts = enrichAppointments(getAppointments());
  const items: any[] = [];
  if (user.role === 'patient') {
    for (const a of appts.filter((x) => String(x.patient_id) === user.id)) {
      const when = new Date(a.appointment_time).getTime();
      if (a.status === 'confirmed') items.push({ id: `n-conf-${a.id}`, type: 'appointment', title: `Visit confirmed with ${a.doctor_name}`, body: `${new Date(a.appointment_time).toLocaleString()}`, ts: a.history?.slice(-1)?.[0]?.at ? new Date(a.history.slice(-1)[0].at).getTime() : a.created_at ? new Date(a.created_at).getTime() : now, link: '/patient/appointments' });
      if (a.status === 'cancelled') items.push({ id: `n-cancel-${a.id}`, type: 'appointment', title: `Visit cancelled: ${a.doctor_name}`, body: a.cancellation_reason ? `Reason: ${a.cancellation_reason}` : 'The visit was cancelled.', ts: a.cancelled_at ? new Date(a.cancelled_at).getTime() : now, link: '/patient/appointments' });
      if (a.status === 'completed') items.push({ id: `n-done-${a.id}`, type: 'appointment', title: `Visit completed with ${a.doctor_name}`, body: a.reason || 'Consultation', ts: a.completed_at ? new Date(a.completed_at).getTime() : when, link: '/patient/medical-records' });
    }
    for (const r of getRecords().filter((x) => String(x.patient_id) === user.id && x.status === 'signed')) {
      items.push({ id: `n-rec-${r.id}`, type: 'record', title: `New visit summary: ${r.visit_type || 'Visit'}`, body: `Signed by ${r.author || 'your clinician'}`, ts: r.signed_at ? new Date(r.signed_at).getTime() : new Date(r.created_at).getTime(), link: '/patient/medical-records' });
    }
    for (const m of getMessages().filter((x) => String(x.patientId) === user.id && x.senderRole === 'doctor' && !x.readByPatient)) {
      items.push({ id: `n-msg-${m.id}`, type: 'message', title: 'New message from your clinician', body: m.text, ts: m.ts, link: '/patient/messages' });
    }
  } else if (user.role === 'doctor') {
    for (const a of appts.filter((x) => String(x.doctor_id) === user.id && x.status === 'pending')) {
      items.push({ id: `n-req-${a.id}`, type: 'appointment', title: `New booking request from ${a.patient_name}`, body: `${new Date(a.appointment_time).toLocaleString()} · ${a.reason || 'Consultation'}`, ts: new Date(a.created_at).getTime(), link: '/doctor/appointments' });
    }
    for (const a of appts.filter((x) => String(x.doctor_id) === user.id && x.status === 'cancelled' && x.cancelled_at && now - new Date(x.cancelled_at).getTime() < 1000 * 60 * 60 * 24 * 14)) {
      items.push({ id: `n-canc-${a.id}`, type: 'appointment', title: `${a.patient_name} cancelled a visit`, body: a.cancellation_reason || '', ts: new Date(a.cancelled_at).getTime(), link: '/doctor/appointments' });
    }
    for (const m of getMessages().filter((x) => String(x.doctorId) === user.id && x.senderRole === 'patient' && !x.readByDoctor)) {
      items.push({ id: `n-dmsg-${m.id}`, type: 'message', title: 'New message from a patient', body: m.text, ts: m.ts, link: '/doctor/messages' });
    }
  }
  return items.sort((a, b) => b.ts - a.ts);
}

function handle(method: string, fullUrl: string, body: any, token: string | null): MockReply | null {
  const [rawPath, rawQuery] = fullUrl.split('?');
  const path = rawPath;
  const query: Record<string, string> = {};
  if (rawQuery) {
    rawQuery.split('&').forEach((pair) => {
      const [k, v] = pair.split('=');
      if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
    });
  }
  const m = method.toUpperCase();
  const user = userFromToken(token);
  const role = user?.role;

  // ---- Auth ----
  if (m === 'POST' && path === '/auth/login') {
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const found = getUsers().find((u) => u.email.toLowerCase() === email);
    const expected = found?.password_hash || (found?.password ? hashPassword(found.password) : '');
    if (!found || !expected || expected !== hashPassword(password)) {
      return { status: 401, data: { detail: 'Invalid email or password.' } };
    }
    try { localStorage.setItem(LAST_LOGIN_KEY, found.email.toLowerCase()); } catch { /* ignore */ }
    return { data: { access_token: `${TOKEN_PREFIX}${found.id}`, token_type: 'bearer', demo: true, user: publicUser(found) } };
  }

  if (m === 'POST' && path === '/auth/register') {
    const email = String(body?.email || '').trim().toLowerCase();
    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return { status: 409, data: { detail: 'Email already registered.' } };
    }
    const id = String(Math.max(0, ...users.map((u) => Number(u.id) || 0)) + 1);
    const fullName = String(body?.full_name || body?.name || email.split('@')[0]);
    const newUser: DemoUser = {
      id, email, password_hash: hashPassword(String(body?.password || '')),
      full_name: fullName, name: fullName,
      role: (['patient', 'doctor', 'admin'].includes(body?.role) ? body.role : 'patient') as Role,
      created_at: new Date().toISOString(),
    };
    saveUser(newUser);
    return { data: { user: publicUser(newUser) } };
  }

  if (path === '/auth/me' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    return { data: { user: publicUser(user) } };
  }
  if (path === '/auth/logout' && m === 'POST') return { data: { detail: 'Logged out' } };

  // ---- Vault key (sample storage only) ----
  if (path === '/vault/key') {
    if (m === 'GET') {
      let email = user?.email.toLowerCase() || '';
      if (!email) { try { email = localStorage.getItem(LAST_LOGIN_KEY) || ''; } catch { /* ignore */ } }
      if (!email) return { status: 401, data: { detail: 'Not authenticated' } };
      const entry = readJSON<Record<string, any>>(KEY_VAULT, {})[email];
      if (!entry) return { status: 404, data: { detail: 'Vault not initialized' } };
      return { data: entry };
    }
    if (m === 'POST') {
      const email = user?.email.toLowerCase() || String(body?.email || '').toLowerCase();
      if (!email) return { status: 401, data: { detail: 'Not authenticated' } };
      const vault = readJSON<Record<string, any>>(KEY_VAULT, {});
      vault[email] = { encrypted_master_key: body?.encrypted_master_key, key_encryption_iv: body?.key_encryption_iv, key_derivation_salt: body?.key_derivation_salt };
      writeJSON(KEY_VAULT, vault);
      return { data: { detail: 'Vault key saved' } };
    }
  }

  // ---- Users ----
  if (path.endsWith('/users/me')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if ((m === 'PATCH' || m === 'PUT') && body && typeof body === 'object') {
      const merged: DemoUser = { ...user, ...body };
      if (body.name) merged.full_name = String(body.name);
      if (body.full_name) merged.name = String(body.full_name);
      merged.email = user.email;
      merged.role = user.role;
      merged.id = user.id;
      saveUser(merged);
      return { data: publicUser(merged) };
    }
    return { data: publicUser(user) };
  }
  if (path.includes('/users/me/avatar')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if (m === 'DELETE') { saveUser({ ...user, avatar: '' }); return { data: { detail: 'Avatar removed', avatar: '' } }; }
    return { data: { avatar: user.avatar || '' } };
  }

  // ---- Doctors ----
  if (/^\/doctors\/[^/]+\/slots$/.test(path) && m === 'GET') {
    const id = decodeURIComponent(path.split('/')[2]);
    const dateStr = query.date || '';
    const exclude = query.exclude || undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { status: 400, data: { detail: 'A valid date is required.' } };
    const doctor = getDoctors().find((d) => String(d.id) === id);
    if (!doctor) return { status: 404, data: { detail: 'Doctor not found.' } };
    const day = slotDate(dateStr, '09:00').getDay();
    const list = getAppointments();
    const now = Date.now();
    const slots = SLOT_VALUES.map((value) => {
      const start = slotDate(dateStr, value);
      const label = SLOT_LABELS[value] || value;
      if (day === 0 || day === 6) return { value, label, available: false, reason: 'Closed on weekends (sample schedule)' };
      if (start.getTime() <= now) return { value, label, available: false, reason: 'Time has passed' };
      if (hasClash(list, id, start, exclude)) return { value, label, available: false, reason: 'Already booked' };
      return { value, label, available: true };
    });
    return { data: { date: dateStr, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time', durationMinutes: DURATION_MIN, slots } };
  }
  if (/^\/doctors\/[^/]+$/.test(path)) {
    const id = decodeURIComponent(path.split('/')[2]);
    const doctor = getDoctors().find((d) => String(d.id) === id);
    if (!doctor) return { status: 404, data: { detail: 'Doctor not found' } };
    if (m === 'PATCH' || m === 'PUT') {
      if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
      if (!(role === 'admin' || (role === 'doctor' && String(user.id) === id))) {
        return { status: 403, data: { detail: 'You can only edit your own doctor profile.' } };
      }
      const patch = { ...(body || {}) };
      // Only admin can change verification status.
      if (patch.verification !== undefined && role !== 'admin') delete patch.verification;
      const updated = { ...doctor, ...patch, id: doctor.id };
      if (updated.specialty) updated.specialization = updated.specialty;
      if (updated.specialization) updated.specialty = updated.specialization;
      saveDoctor(updated);
      return { data: updated };
    }
    return { data: doctor };
  }
  if (path === '/doctors' || path === '/doctors/') return { data: getDoctors() };

  // ---- Appointments ----
  if (/^\/appointments\/[^/]+$/.test(path) && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[2]);
    const list = enrichAppointments(getAppointments());
    const appt = list.find((a) => String(a.id) === id);
    if (!appt) return { status: 404, data: { detail: 'Appointment not found' } };
    if (role === 'patient' && String(appt.patient_id) !== user.id) return { status: 403, data: { detail: 'This visit belongs to another patient.' } };
    if (role === 'doctor' && String(appt.doctor_id) !== user.id) return { status: 403, data: { detail: 'This visit belongs to another doctor.' } };
    return { data: appt };
  }
  if (/^\/appointments\/[^/]+$/.test(path) && (m === 'PATCH' || m === 'PUT')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[2]);
    const list = getAppointments();
    const idx = list.findIndex((a) => String(a.id) === id);
    if (idx < 0) return { status: 404, data: { detail: 'Appointment not found' } };
    const current = list[idx];
    const patch = body || {};
    const isPatient = role === 'patient';
    const isDoctor = role === 'doctor';
    const isAdmin = role === 'admin';
    if (isPatient && String(current.patient_id) !== user.id) return { status: 403, data: { detail: 'You can only change your own visits.' } };
    if (isDoctor && String(current.doctor_id) !== user.id) return { status: 403, data: { detail: 'You can only change your own visits.' } };
    if (!isPatient && !isDoctor && !isAdmin) return { status: 403, data: { detail: 'Not allowed.' } };

    const now = Date.now();
    const currentTime = new Date(current.appointment_time).getTime();
    const upcoming = currentTime > now;
    const history = Array.isArray(current.history) ? [...current.history] : [];
    const updated: any = { ...current };
    const nextStatus = patch.status;

    if (isPatient) {
      if (patch.status && patch.status !== 'cancelled') return { status: 403, data: { detail: 'Patients can only cancel or reschedule their visits.' } };
      if (!['pending', 'confirmed'].includes(current.status)) {
        return { status: 400, data: { detail: `This visit is ${current.status.replace('_', ' ')} and can no longer be changed.` } };
      }
      if (!upcoming) return { status: 400, data: { detail: 'Past visits cannot be cancelled or rescheduled.' } };
      if (patch.status === 'cancelled') {
        updated.status = 'cancelled';
        updated.cancellation_reason = String(patch.cancellation_reason || patch.reason || '').trim();
        updated.cancelled_at = new Date().toISOString();
        history.push({ status: 'cancelled', at: updated.cancelled_at, by: 'patient', reason: updated.cancellation_reason });
      } else {
        const newDoctor = patch.doctor_id !== undefined ? String(patch.doctor_id) : String(current.doctor_id);
        const newTime = patch.appointment_time !== undefined ? new Date(patch.appointment_time) : new Date(current.appointment_time);
        if (!(newDoctor && getDoctors().some((d) => String(d.id) === newDoctor))) return { status: 400, data: { detail: 'Choose a valid doctor.' } };
        if (!Number.isFinite(newTime.getTime()) || newTime.getTime() <= now) return { status: 400, data: { detail: 'Choose a future date and time.' } };
        if (hasClash(list, newDoctor, newTime, current.id)) return { status: 409, data: { detail: 'That slot was just taken for this doctor. Pick another time.' } };
        updated.doctor_id = newDoctor;
        updated.appointment_time = newTime.toISOString();
        if (patch.type) updated.type = patch.type;
        if (patch.reason !== undefined) updated.reason = patch.reason;
        if (patch.service) updated.service = patch.service;
        updated.status = autoConfirmEnabled() ? 'confirmed' : 'pending';
        updated.rescheduled_from = current.appointment_time;
        updated.cancellation_reason = '';
        history.push({ status: updated.status, at: new Date().toISOString(), by: 'patient', note: 'Rescheduled' });
      }
    } else if (isDoctor || isAdmin) {
      if (patch.appointment_time !== undefined || patch.doctor_id !== undefined) {
        return { status: 403, data: { detail: 'Only the patient can reschedule this visit.' } };
      }
      if (nextStatus) {
        if (nextStatus === current.status) return { data: enrichAppointments([current])[0] };
        const started = currentTime <= now;
        const allowed: Record<string, string[]> = {
          pending: ['confirmed', 'cancelled'],
          confirmed: ['in_progress', 'cancelled', started ? 'completed' : ''],
          in_progress: ['completed', 'cancelled'],
          cancelled: isAdmin ? ['confirmed'] : [],
          completed: [],
        };
        if (!(allowed[current.status] || []).includes(nextStatus)) {
          return { status: 400, data: { detail: nextStatus === 'completed' ? 'Start the consultation first, or wait until the visit start time has passed.' : `A ${current.status.replace('_', ' ')} visit cannot change to ${nextStatus.replace('_', ' ')}.` } };
        }
        if (nextStatus === 'cancelled' && !upcoming && !isAdmin) {
          return { status: 400, data: { detail: 'Past visits cannot be cancelled.' } };
        }
        updated.status = nextStatus;
        if (nextStatus === 'cancelled') {
          updated.cancellation_reason = String(patch.cancellation_reason || '').trim() || (isDoctor || isAdmin ? 'Cancelled by clinic' : '');
          updated.cancelled_at = new Date().toISOString();
        }
        if (nextStatus === 'completed') updated.completed_at = new Date().toISOString();
        if (nextStatus === 'confirmed' && current.status === 'cancelled') { updated.cancellation_reason = ''; updated.cancelled_at = undefined; }
        history.push({ status: nextStatus, at: new Date().toISOString(), by: role, reason: updated.cancellation_reason });
      }
    }

    updated.id = current.id;
    updated.history = history;
    list[idx] = updated;
    setAppointments(list);
    return { data: enrichAppointments([updated])[0] };
  }

  if (path === '/appointments' && m === 'POST') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if (role !== 'patient') return { status: 403, data: { detail: 'Only patients can book visits.' } };
    const doctorId = String(body?.doctor_id ?? '');
    const doctor = getDoctors().find((d) => String(d.id) === doctorId);
    if (!doctor) return { status: 400, data: { detail: 'Choose a valid doctor.' } };
    const time = new Date(body?.appointment_time || '');
    if (!Number.isFinite(time.getTime())) return { status: 400, data: { detail: 'Choose a valid date and time.' } };
    if (time.getTime() <= Date.now()) return { status: 400, data: { detail: 'Choose a future date and time.' } };
    const list = getAppointments();
    if (hasClash(list, doctorId, time)) return { status: 409, data: { detail: 'That slot is already booked for this doctor. Pick another time.' } };
    const confirmed = autoConfirmEnabled();
    const created = {
      id: `a${Date.now()}`, patient_id: user.id, doctor_id: doctorId,
      appointment_time: time.toISOString(), reason: String(body?.reason || 'General consultation').trim() || 'General consultation',
      type: body?.type || 'in-person', service: body?.service || 'General',
      status: confirmed ? 'confirmed' : 'pending', created_at: new Date().toISOString(),
      history: [{ status: confirmed ? 'confirmed' : 'pending', at: new Date().toISOString(), by: confirmed ? 'admin auto-confirm' : 'patient' }],
    };
    list.push(created);
    setAppointments(list);
    return { data: enrichAppointments([created])[0] };
  }
  if (path === '/appointments' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    let list = getAppointments();
    if (role === 'patient') list = list.filter((a) => String(a.patient_id) === user.id);
    else if (role === 'doctor') list = list.filter((a) => String(a.doctor_id) === user.id);
    return { data: enrichAppointments(list) };
  }

  // ---- Messages (one shared store keyed by patient + doctor) ----
  if (path === '/messages/threads' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const users = getUsers();
    const docs = getDoctors();
    const all = getMessages();
    const visible = all.filter((msg) => {
      if (role === 'patient') return String(msg.patientId) === user.id;
      if (role === 'doctor') return String(msg.doctorId) === user.id;
      return false;
    });
    // Doctors also see patients with a visit but no messages yet.
    const groups = new Map<string, any>();
    if (role === 'doctor') {
      for (const a of getAppointments().filter((x) => String(x.doctor_id) === user.id)) {
        const key = `${a.patient_id}:${user.id}`;
        if (groups.has(key)) continue;
        const pu = users.find((u) => String(u.id) === String(a.patient_id));
        groups.set(key, { patientId: String(a.patient_id), doctorId: user.id, doctorName: user.full_name, doctorSpecialty: '', doctorAvatar: '', patientName: pu?.full_name || 'Demo Patient', patientEmail: pu?.email || '', messages: [], unread: 0 });
      }
    }
    for (const msg of visible) {
      const key = `${msg.patientId}:${msg.doctorId}`;
      if (!groups.has(key)) {
        const doc = docs.find((d) => String(d.id) === String(msg.doctorId));
        const pu = users.find((u) => String(u.id) === String(msg.patientId));
        groups.set(key, {
          patientId: String(msg.patientId), doctorId: String(msg.doctorId),
          doctorName: doc?.full_name || 'Doctor', doctorSpecialty: doc?.specialty || '', doctorAvatar: doc?.avatar || '',
          patientName: pu?.full_name || 'Demo Patient', patientEmail: pu?.email || '', messages: [], unread: 0,
        });
      }
      const g = groups.get(key);
      g.messages.push(msg);
      g.messages.sort((a: any, b: any) => a.ts - b.ts);
      if (role === 'patient' && msg.senderRole === 'doctor' && !msg.readByPatient) g.unread += 1;
      if (role === 'doctor' && msg.senderRole === 'patient' && !msg.readByDoctor) g.unread += 1;
    }
    return { data: { threads: Array.from(groups.values()) } };
  }
  if (path === '/messages/read' && m === 'POST') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const patientId = String(body?.patientId || '');
    const doctorId = String(body?.doctorId || '');
    const all = getMessages().map((msg) => {
      if (String(msg.patientId) !== patientId || String(msg.doctorId) !== doctorId) return msg;
      if (role === 'patient') return { ...msg, readByPatient: true };
      if (role === 'doctor') return { ...msg, readByDoctor: true };
      return msg;
    });
    writeJSON(KEY_MESSAGES, all);
    return { data: { detail: 'Marked as read' } };
  }
  if (path === '/messages' && m === 'POST') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const text = String(body?.text || '').trim();
    if (!text) return { status: 400, data: { detail: 'Write a message first.' } };
    let patientId = '';
    let doctorId = '';
    if (role === 'patient') {
      patientId = user.id;
      doctorId = String(body?.doctorId || body?.doctor_id || '');
      if (!getDoctors().some((d) => String(d.id) === doctorId)) return { status: 400, data: { detail: 'Choose a doctor.' } };
    } else if (role === 'doctor') {
      doctorId = user.id;
      patientId = String(body?.patientId || body?.patient_id || '');
      const allowed = new Set(getAppointments().filter((a) => String(a.doctor_id) === user.id).map((a) => String(a.patient_id)));
      if (!allowed.has(patientId)) return { status: 403, data: { detail: 'You can only message patients with a visit with you.' } };
    } else {
      return { status: 403, data: { detail: 'Admins cannot send chat messages.' } };
    }
    const msg = { id: `m-${Date.now()}`, patientId, doctorId, senderRole: role, text, ts: Date.now(), readByPatient: role === 'patient', readByDoctor: role === 'doctor' };
    const all = getMessages();
    all.push(msg);
    writeJSON(KEY_MESSAGES, all);
    return { data: msg };
  }

  // ---- Notifications ----
  if (path === '/notifications' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const items = buildNotifications(user);
    return { data: { items, unread: items.filter((n) => n.type === 'message' || n.type === 'appointment' || n.type === 'record').length } };
  }

  // ---- Patient dashboard ----
  if (path === '/patient/dashboard' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const appointmentList = enrichAppointments(getAppointments().filter((a) => String(a.patient_id) === user.id));
    const upcoming = appointmentList
      .filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && new Date(a.appointment_time).getTime() >= Date.now())
      .sort((a, b) => new Date(a.appointment_time).getTime() - new Date(b.appointment_time).getTime());
    const recent = getRecords()
      .filter((r) => String(r.patient_id) === user.id && r.status === 'signed')
      .slice(-3).reverse()
      .map((r) => ({ id: r.id, title: r.visit_type || 'Visit', summary: r.assessment || 'Sample visit summary.', created_at: r.created_at, author: r.author }));
    const unread = getMessages().filter((msg) => String(msg.patientId) === user.id && msg.senderRole === 'doctor' && !msg.readByPatient).length;
    return { data: { upcoming_appointments: upcoming, recent_records: recent, unread_messages: unread } };
  }

  // ---- Medical records ----
  if (/^\/medical-records\/[^/]+$/.test(path) && (m === 'PATCH' || m === 'PUT')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[2]);
    const list = getRecords();
    const idx = list.findIndex((r) => String(r.id) === id);
    if (idx < 0) return { status: 404, data: { detail: 'Record not found' } };
    const rec = list[idx];
    if (!(role === 'doctor' && String(rec.doctor_id) === user.id)) return { status: 403, data: { detail: 'Only the authoring doctor can change this note.' } };
    if (rec.status === 'signed') return { status: 400, data: { detail: 'Signed notes cannot be changed.' } };
    const patch = body || {};
    const next = { ...rec };
    ['concern', 'assessment', 'plan', 'follow_up', 'visit_type'].forEach((k) => { if (patch[k] !== undefined) next[k] = String(patch[k]); });
    if (patch.status === 'signed') {
      if (!String(next.concern || '').trim() || !String(next.assessment || '').trim() || !String(next.plan || '').trim()) {
        return { status: 400, data: { detail: 'Add a concern, assessment and plan before signing.' } };
      }
      next.status = 'signed';
      next.signed_at = new Date().toISOString();
      next.author = user.full_name;
      if (next.appointment_id && !String(next.appointment_id).startsWith('manual')) {
        const appts = getAppointments();
        const ai = appts.findIndex((a) => String(a.id) === String(next.appointment_id));
        if (ai >= 0 && appts[ai].status !== 'completed' && appts[ai].status !== 'cancelled') {
          appts[ai] = { ...appts[ai], status: 'completed', completed_at: new Date().toISOString(), history: [...(appts[ai].history || []), { status: 'completed', at: new Date().toISOString(), by: 'doctor', note: 'Visit summary signed' }] };
          setAppointments(appts);
        }
      }
    }
    list[idx] = next;
    setRecords(list);
    return { data: next };
  }
  if (path === '/medical-records') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if (m === 'GET') {
      let list = getRecords();
      if (role === 'patient') list = list.filter((r) => String(r.patient_id) === user.id && r.status === 'signed');
      else if (role === 'doctor') list = list.filter((r) => String(r.doctor_id) === user.id);
      if (query.patient) list = list.filter((r) => String(r.patient_id) === query.patient);
      if (query.appointment) list = list.filter((r) => String(r.appointment_id) === query.appointment);
      const users = getUsers();
      const enriched = list.map((r) => {
        const pu = users.find((u) => String(u.id) === String(r.patient_id));
        return { ...r, patient_name: pu?.full_name || pu?.name || 'Demo Patient' };
      });
      return { data: enriched.sort((a, b) => +new Date(b.created_at || 0) - +new Date(a.created_at || 0)) };
    }
    if (m === 'POST') {
      if (role !== 'doctor') return { status: 403, data: { detail: 'Only clinicians create visit notes in this demo.' } };
      const appointmentId = String(body?.appointment_id || '');
      const existing = getRecords();
      if (appointmentId) {
        const dupe = existing.find((r) => String(r.appointment_id) === appointmentId);
        if (dupe) return { data: dupe };
      }
      let patientId = String(body?.patient_id || '');
      if (appointmentId) {
        const appt = getAppointments().find((a) => String(a.id) === appointmentId);
        if (!appt || String(appt.doctor_id) !== user.id) return { status: 403, data: { detail: 'You can only write notes for your own visits.' } };
        patientId = String(appt.patient_id);
      } else {
        const allowed = new Set(getAppointments().filter((a) => String(a.doctor_id) === user.id).map((a) => String(a.patient_id)));
        if (!allowed.has(patientId)) return { status: 403, data: { detail: 'You can only write notes for your own patients.' } };
      }
      const created = {
        id: `r${Date.now()}`, appointment_id: appointmentId || `manual-${Date.now()}`, patient_id: patientId, doctor_id: user.id,
        visit_type: body?.visit_type || 'Visit summary', concern: body?.concern || '', assessment: body?.assessment || '', plan: body?.plan || '',
        follow_up: body?.follow_up || '', status: 'draft', author: user.full_name, created_at: new Date().toISOString(),
      };
      existing.push(created);
      setRecords(existing);
      return { data: created };
    }
  }

  // ---- Patients ----
  if (path === '/patients' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const pats = DEFAULT_PATIENTS.filter((p) => getUsers().some((u) => String(u.id) === String(p.user_id))).map(patientRecord);
    if (role === 'patient') return { data: pats.filter((p) => String(p.user_id) === user.id) };
    if (role === 'doctor') {
      const mine = new Set(getAppointments().filter((a) => String(a.doctor_id) === user.id).map((a) => String(a.patient_id)));
      return { data: pats.filter((p) => mine.has(String(p.user_id))) };
    }
    return { data: pats };
  }

  // ---- Admin ----
  if (path === '/admin/stats' && m === 'GET') {
    if (!user || role !== 'admin') return { status: 403, data: { detail: 'Admin only.' } };
    const users = getUsers();
    const docs = getDoctors();
    const appts = getAppointments();
    return {
      data: {
        total_users: users.length, doctors: docs.length, patients: users.filter((u) => u.role === 'patient').length,
        appointments: appts.length,
        pending: appts.filter((a) => a.status === 'pending').length,
        confirmed: appts.filter((a) => a.status === 'confirmed').length,
        in_progress: appts.filter((a) => a.status === 'in_progress').length,
        completed: appts.filter((a) => a.status === 'completed').length,
        cancelled: appts.filter((a) => a.status === 'cancelled').length,
        signed_records: getRecords().filter((r) => r.status === 'signed').length,
        draft_records: getRecords().filter((r) => r.status === 'draft').length,
        messages: getMessages().length,
        source: 'demo-local',
      },
    };
  }
  if (path === '/admin/analytics' && m === 'GET') {
    if (!user || role !== 'admin') return { status: 403, data: { detail: 'Admin only.' } };
    const users = getUsers();
    const docs = getDoctors();
    const appts = enrichAppointments(getAppointments());
    const records = getRecords();
    const specMap = new Map<string, number>();
    docs.forEach((d) => {
      const key = d.specialty || d.specialization || 'General';
      specMap.set(key, (specMap.get(key) || 0) + appts.filter((a) => String(a.doctor_id) === String(d.id)).length);
    });
    return {
      data: {
        users: users.length,
        patients: users.filter((u) => u.role === 'patient').length,
        doctors: docs.length,
        appointments: appts.length,
        byStatus: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => ({ status: s, count: appts.filter((a) => a.status === s).length })),
        bySpecialty: Array.from(specMap.entries()).map(([name, count]) => ({ name, count })),
        verification: ['verified', 'pending', 'rejected'].map((v) => ({ status: v, count: docs.filter((d) => (d.verification || 'pending') === v).length })),
        records: { signed: records.filter((r) => r.status === 'signed').length, draft: records.filter((r) => r.status === 'draft').length },
        completedVisits: appts.filter((a) => a.status === 'completed').length,
        source: 'demo-local',
      },
    };
  }
  if (path === '/admin/users' && m === 'GET') {
    if (!user || role !== 'admin') return { status: 403, data: { detail: 'Admin only.' } };
    return { data: getUsers().map((u) => publicUser({ ...u, created_at: u.created_at || '2024-01-15T10:00:00Z' })) };
  }
  if (/^\/admin\/users\/[^/]+$/.test(path) && (m === 'PATCH' || m === 'PUT')) {
    if (!user || role !== 'admin') return { status: 403, data: { detail: 'Admin only.' } };
    const id = decodeURIComponent(path.split('/')[3]);
    const target = getUsers().find((u) => String(u.id) === id);
    if (!target) return { status: 404, data: { detail: 'User not found' } };
    const nextRole = body?.role && ['patient', 'doctor', 'admin'].includes(body.role) ? body.role : target.role;
    if (String(user.id) === id && nextRole !== target.role) return { status: 400, data: { detail: 'You cannot change your own role.' } };
    const updated: DemoUser = { ...target, role: nextRole };
    if (body?.full_name) { updated.full_name = String(body.full_name); updated.name = String(body.full_name); }
    saveUser(updated);
    return { data: publicUser(updated) };
  }
  if (/^\/admin\/users\/[^/]+$/.test(path) && m === 'DELETE') {
    if (!user || role !== 'admin') return { status: 403, data: { detail: 'Admin only.' } };
    const id = decodeURIComponent(path.split('/')[3]);
    const target = getUsers().find((u) => String(u.id) === id);
    if (!target) return { status: 404, data: { detail: 'User not found' } };
    if (String(user.id) === id) return { status: 400, data: { detail: 'You cannot delete your own account.' } };
    const stored = readJSON<DemoUser[]>(KEY_USERS, []).filter((u) => String(u.id) !== id);
    const isSeed = DEFAULT_USERS.some((d) => String(d.id) === id || d.email.toLowerCase() === target.email.toLowerCase());
    if (isSeed) stored.push({ ...target, _deleted: true });
    writeJSON(KEY_USERS, stored);
    return { data: { detail: 'User deleted' } };
  }

  return null;
}

function parseBody(data: any) {
  if (typeof data === 'string') {
    try { return JSON.parse(data); } catch { return data; }
  }
  return data;
}

export const demoAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toUpperCase();
  const url = config.url || '';
  const token = (config.headers as any)?.Authorization || (config.headers as any)?.authorization || null;
  const rawBody = config.data !== undefined ? config.data : (config as any).body;
  const body = parseBody(rawBody);
  const reply = handle(method, url, body, token);

  if (reply) {
    const status = reply.status ?? 200;
    if (status >= 400) {
      const response = { data: reply.data ?? { detail: 'Request failed' }, status, statusText: status === 401 ? 'Unauthorized' : 'Error', headers: {}, config, request: null };
      throw new AxiosError(
        (reply.data && (reply.data.detail || reply.data.message)) || `Request failed with status ${status}`,
        status === 401 ? 'ERR_UNAUTHORIZED' : 'ERR_BAD_REQUEST',
        config, null, response as any,
      );
    }
    return { data: reply.data, status, statusText: 'OK', headers: {}, config, request: null };
  }

  if (method === 'GET') return { data: [], status: 200, statusText: 'OK', headers: {}, config, request: null };
  const response = { data: { detail: `Demo mode: ${method} ${url} is not available.` }, status: 404, statusText: 'Not Found', headers: {}, config, request: null };
  throw new AxiosError(response.data.detail, 'ERR_BAD_REQUEST', config, null, response as any);
};

// Some pages call window.fetch directly with `${API_URL}/api/v1/...` paths.
export function installDemoFetch() {
  if (typeof window === 'undefined' || (window as any).__smartcareDemoFetch) return;
  (window as any).__smartcareDemoFetch = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: any, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : (input?.url || '');
    const method = (init?.method || 'GET').toUpperCase();
    const idx = url.indexOf('/api/v1');
    if (idx >= 0) {
      const path = url.slice(idx + '/api/v1'.length) || '/';
      const token = localStorage.getItem('access_token');
      const reply = handle(method, path, parseBody(init?.body), token);
      if (reply) {
        return new Response(JSON.stringify(reply.data ?? {}), { status: reply.status ?? 200, headers: { 'Content-Type': 'application/json' } });
      }
    }
    return originalFetch(input, init);
  };
}
