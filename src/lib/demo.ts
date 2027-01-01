/// <reference types="vite/client" />
// Local demo mode. Serves mock API responses from the browser so the demo
// accounts and pages work without a live backend.
// Disable with VITE_DEMO_MODE=false (a real VITE_API_URL is then used).
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';

const env = (import.meta as any).env || {};
export const DEMO_MODE = String(env.VITE_DEMO_MODE ?? '').toLowerCase() === 'true'
  || (String(env.VITE_DEMO_MODE ?? '').toLowerCase() !== 'false' && !env.VITE_API_URL);

const KEY_USERS = 'smartcare_demo_users';
const KEY_RECORDS = 'smartcare_demo_records';
const KEY_VAULT = 'smartcare_demo_vault';
const KEY_STATE = 'smartcare_demo_state';
const TOKEN_PREFIX = 'demo-token-';

type DemoUser = {
  id: string;
  email: string;
  password?: string;
  full_name: string;
  name: string;
  role: 'patient' | 'doctor' | 'admin';
  created_at?: string;
  avatar?: string;
  _deleted?: boolean;
};

const DEFAULT_USERS: DemoUser[] = [
  {
    id: '1',
    email: 'demo.patient@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Demo Patient',
    name: 'Demo Patient',
    role: 'patient',
    created_at: '2024-01-15T10:00:00Z',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
  },
  {
    id: '2',
    email: 'demo.doctor@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Dr. Sarah Johnson',
    name: 'Dr. Sarah Johnson',
    role: 'doctor',
    created_at: '2024-01-10T09:00:00Z',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face',
  },
  {
    id: '3',
    email: 'demo.admin@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Demo Admin',
    name: 'Demo Admin',
    role: 'admin',
    created_at: '2024-01-01T08:00:00Z',
  },
  {
    id: '4',
    email: 'sarah.jones@example.com',
    password: 'DemoPass123!',
    full_name: 'Sarah Jones',
    name: 'Sarah Jones',
    role: 'patient',
    created_at: '2024-02-03T11:20:00Z',
  },
  {
    id: '5',
    email: 'john.doe@example.com',
    password: 'DemoPass123!',
    full_name: 'John Doe',
    name: 'John Doe',
    role: 'patient',
    created_at: '2024-02-18T14:05:00Z',
  },
  {
    id: '6',
    email: 'michael.chen@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Dr. Michael Chen',
    name: 'Dr. Michael Chen',
    role: 'doctor',
    created_at: '2024-01-12T09:30:00Z',
  },
  {
    id: '7',
    email: 'emily.rodriguez@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Dr. Emily Rodriguez',
    name: 'Dr. Emily Rodriguez',
    role: 'doctor',
    created_at: '2024-01-14T10:15:00Z',
  },
  {
    id: '8',
    email: 'james.wilson@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Dr. James Wilson',
    name: 'Dr. James Wilson',
    role: 'doctor',
    created_at: '2024-01-20T08:45:00Z',
  },
  {
    id: '9',
    email: 'lisa.park@smartcare.local',
    password: 'DemoPass123!',
    full_name: 'Dr. Lisa Park',
    name: 'Dr. Lisa Park',
    role: 'doctor',
    created_at: '2024-01-25T13:00:00Z',
  },
];

const DEMO_DOCTORS: any[] = [
  {
    id: 2,
    name: 'Dr. Sarah Johnson',
    full_name: 'Dr. Sarah Johnson',
    email: 'demo.doctor@smartcare.local',
    specialization: 'Cardiology',
    specialty: 'Cardiology',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face',
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face',
    bio: 'Board-certified cardiologist with over 15 years of experience in preventive cardiology and heart surgery.',
    about: 'Dr. Sarah Johnson is a board-certified cardiologist with over 15 years of experience helping patients manage heart health. She focuses on preventive care, cardiac catheterization and long-term recovery plans.',
    rating: 4.9,
    reviewCount: 127,
    experience: '15+ years',
    location: 'Downtown Medical Center',
    education: 'Harvard Medical School',
    certifications: ['Board Certified Cardiologist', 'FACC', 'FSCAI'],
    specializations: ['Heart Surgery', 'Cardiac Catheterization', 'Preventive Cardiology'],
    languages: ['English', 'Spanish'],
    insuranceAccepted: ['Blue Cross', 'Aetna', 'Cigna', 'United Healthcare'],
  },
  {
    id: 3,
    name: 'Dr. Michael Chen',
    full_name: 'Dr. Michael Chen',
    email: 'michael.chen@smartcare.local',
    specialization: 'Emergency Medicine',
    specialty: 'Emergency Medicine',
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&crop=face',
    image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&crop=face',
    bio: 'Emergency physician trained in trauma care and rapid assessment.',
    about: 'Dr. Michael Chen leads the emergency team at SmartCare. He has 12 years of experience in urgent care and trauma response.',
    rating: 4.8,
    reviewCount: 98,
    experience: '12+ years',
    location: 'Emergency Department',
    education: 'Johns Hopkins University',
    certifications: ['Board Certified in Emergency Medicine'],
    specializations: ['Trauma Care', 'Urgent Care'],
    languages: ['English', 'Mandarin'],
    insuranceAccepted: ['Blue Cross', 'Aetna', 'Cigna'],
  },
  {
    id: 4,
    name: 'Dr. Emily Rodriguez',
    full_name: 'Dr. Emily Rodriguez',
    email: 'emily.rodriguez@smartcare.local',
    specialization: 'Pediatrics',
    specialty: 'Pediatrics',
    avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&crop=face',
    image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&crop=face',
    bio: 'Pediatrician focused on child development and preventive care.',
    about: 'Dr. Emily Rodriguez provides warm, family-centered care for children from birth to age 18, with a special interest in asthma and allergies.',
    rating: 4.9,
    reviewCount: 143,
    experience: '10+ years',
    location: "Children's Health Center",
    education: 'Stanford University School of Medicine',
    certifications: ['Board Certified Pediatrician'],
    specializations: ['Child Development', 'Pediatric Asthma'],
    languages: ['English', 'Spanish'],
    insuranceAccepted: ['Blue Cross', 'Cigna', 'United Healthcare'],
  },
  {
    id: 5,
    name: 'Dr. James Wilson',
    full_name: 'Dr. James Wilson',
    email: 'james.wilson@smartcare.local',
    specialization: 'Orthopedics',
    specialty: 'Orthopedics',
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&h=300&fit=crop&crop=face',
    image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&h=300&fit=crop&crop=face',
    bio: 'Orthopedic surgeon specializing in sports injuries and joint replacement.',
    about: 'Dr. James Wilson treats bone and joint problems for athletes and older adults. He has performed more than 2,000 knee and hip procedures.',
    rating: 4.7,
    reviewCount: 86,
    experience: '14+ years',
    location: 'Sports Medicine Clinic',
    education: 'Mayo Clinic Alix School of Medicine',
    certifications: ['Board Certified Orthopedic Surgeon'],
    specializations: ['Sports Injuries', 'Joint Replacement'],
    languages: ['English'],
    insuranceAccepted: ['Blue Cross', 'Aetna', 'United Healthcare'],
  },
  {
    id: 6,
    name: 'Dr. Lisa Park',
    full_name: 'Dr. Lisa Park',
    email: 'lisa.park@smartcare.local',
    specialization: 'Dermatology',
    specialty: 'Dermatology',
    avatar: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=300&h=300&fit=crop&crop=face',
    image: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=300&h=300&fit=crop&crop=face',
    bio: 'Dermatologist experienced in skin cancer screening and cosmetic care.',
    about: 'Dr. Lisa Park offers medical and cosmetic skin care, including annual skin screening, acne treatment and mole checks.',
    rating: 4.8,
    reviewCount: 74,
    experience: '9+ years',
    location: 'Dermatology Center',
    education: 'Yale School of Medicine',
    certifications: ['Board Certified Dermatologist'],
    specializations: ['Skin Screening', 'Cosmetic Dermatology'],
    languages: ['English', 'Korean'],
    insuranceAccepted: ['Aetna', 'Cigna', 'United Healthcare'],
  },
];

const DEFAULT_PATIENTS = [
  {
    id: '101',
    user_id: '1',
    name: 'Demo Patient',
    email: 'demo.patient@smartcare.local',
    date_of_birth: '1988-06-12',
    gender: 'Male',
    blood_group: 'O+',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
  },
  {
    id: '102',
    user_id: '4',
    name: 'Sarah Jones',
    email: 'sarah.jones@example.com',
    date_of_birth: '1992-03-04',
    gender: 'Female',
    blood_group: 'A+',
  },
  {
    id: '103',
    user_id: '5',
    name: 'John Doe',
    email: 'john.doe@example.com',
    date_of_birth: '1979-11-22',
    gender: 'Male',
    blood_group: 'B-',
  },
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
    merged.push(s ? { ...d, ...s } : d);
  }
  for (const u of stored) {
    if (u._deleted) continue;
    if (!merged.some((m) => m.email.toLowerCase() === u.email.toLowerCase())) merged.push(u);
  }
  return merged;
}

function saveUser(user: DemoUser) {
  const stored = readJSON<DemoUser[]>(KEY_USERS, []);
  const next = stored.filter((u) => u.id !== user.id);
  next.push(user);
  writeJSON(KEY_USERS, next);
}

function getDoctors(): any[] {
  const stored = readJSON<any[]>('smartcare_demo_doctors', []);
  return DEMO_DOCTORS.map((d) => stored.find((s) => String(s.id) === String(d.id)) || d);
}

function saveDoctor(doctor: any) {
  const stored = readJSON<any[]>('smartcare_demo_doctors', []);
  const next = stored.filter((d) => String(d.id) !== String(doctor.id));
  next.push(doctor);
  writeJSON('smartcare_demo_doctors', next);
}

function getAppointments(): any[] {
  return readJSON<any[]>('smartcare_demo_appointments', [
    {
      id: 'a1',
      doctor_id: 'Sarah Johnson',
      appointment_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      reason: 'Follow-up consultation',
      type: 'in-person',
      status: 'confirmed',
    },
    {
      id: 'a2',
      doctor_id: 'Lisa Park',
      appointment_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      reason: 'Annual skin screening',
      type: 'video',
      status: 'pending',
    },
  ]);
}

function getRecords(): any[] {
  return readJSON<any[]>(KEY_RECORDS, []);
}

function publicUser(u: DemoUser) {
  const { password: _password, ...rest } = u;
  return rest;
}

function userFromToken(token: string | undefined | null): DemoUser | null {
  if (!token) return null;
  const raw = token.replace(/^Bearer\s+/i, '');
  if (!raw.startsWith(TOKEN_PREFIX)) return null;
  const id = raw.slice(TOKEN_PREFIX.length);
  return getUsers().find((u) => u.id === id) || null;
}

type MockReply = { status?: number; data?: any };

// Remember the email of the last successful login so the vault key can be
// fetched right after login, before the token is stored on the client.
let lastLoginEmail: string | null = null;

function handle(method: string, url: string, body: any, token: string | null): MockReply | null {
  const path = url.split('?')[0];
  const m = method.toUpperCase();
  const user = userFromToken(token);

  // ---- Auth ----
  if (m === 'POST' && path === '/auth/login') {
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');
    const found = getUsers().find((u) => u.email.toLowerCase() === email);
    if (!found || found.password !== password) {
      return { status: 401, data: { detail: 'Invalid email or password.' } };
    }
    lastLoginEmail = found.email.toLowerCase();
    return { data: { access_token: `${TOKEN_PREFIX}${found.id}`, token_type: 'bearer', user: publicUser(found) } };
  }

  if (m === 'POST' && path === '/auth/register') {
    const email = String(body?.email || '').trim().toLowerCase();
    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return { status: 409, data: { detail: 'Email already registered.' } };
    }
    const id = String(Math.max(0, ...users.map((u) => Number(u.id) || 0)) + 1);
    const newUser: DemoUser = {
      id,
      email,
      password: String(body?.password || ''),
      full_name: body?.full_name || body?.name || email.split('@')[0],
      name: body?.full_name || body?.name || email.split('@')[0],
      role: (body?.role || 'patient') as DemoUser['role'],
      created_at: new Date().toISOString(),
    };
    saveUser(newUser);
    // Store the wrapped vault key sent at registration, if any.
    if (body?.encrypted_master_key) {
      const vault = readJSON<Record<string, any>>(KEY_VAULT, {});
      vault[email] = {
        encrypted_master_key: body.encrypted_master_key,
        key_encryption_iv: body.key_encryption_iv,
        key_derivation_salt: body.key_derivation_salt,
      };
      writeJSON(KEY_VAULT, vault);
    }
    return { data: { user: publicUser(newUser) } };
  }

  if (path === '/auth/me' && m === 'GET') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    return { data: { user: publicUser(user) } };
  }

  if (path === '/auth/logout' && m === 'POST') {
    return { data: { detail: 'Logged out' } };
  }

  // ---- Vault key ----
  if (path === '/vault/key') {
    if (m === 'GET') {
      const email = user?.email.toLowerCase() || lastLoginEmail;
      if (!email) return { status: 401, data: { detail: 'Not authenticated' } };
      const vault = readJSON<Record<string, any>>(KEY_VAULT, {});
      const entry = vault[email];
      if (!entry) return { status: 404, data: { detail: 'Vault not initialized' } };
      return { data: entry };
    }
    if (m === 'POST') {
      const email = user?.email.toLowerCase() || String(body?.email || '').toLowerCase();
      if (!email) return { status: 401, data: { detail: 'Not authenticated' } };
      const vault = readJSON<Record<string, any>>(KEY_VAULT, {});
      vault[email] = {
        encrypted_master_key: body?.encrypted_master_key,
        key_encryption_iv: body?.key_encryption_iv,
        key_derivation_salt: body?.key_derivation_salt,
      };
      writeJSON(KEY_VAULT, vault);
      return { data: { detail: 'Vault key saved' } };
    }
  }

  // ---- Users ----
  if (path.endsWith('/users/me')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if (m === 'PATCH') {
      if (body && typeof body === 'object') {
        const merged: DemoUser = { ...user, ...body };
        if (body.name) merged.full_name = body.name;
        saveUser(merged);
        return { data: publicUser(merged) };
      }
      return { data: publicUser(user) };
    }
    return { data: publicUser(user) };
  }
  if (path.includes('/users/me/avatar')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    if (m === 'DELETE') return { data: { detail: 'Avatar removed' } };
    return { data: { avatar: user.avatar || '' } };
  }

  // ---- Doctors ----
  if (/^\/doctors\/[^/]+$/.test(path)) {
    const id = decodeURIComponent(path.split('/')[2]);
    const doctor = getDoctors().find((d) => String(d.id) === id);
    if (!doctor) return { status: 404, data: { detail: 'Doctor not found' } };
    if (m === 'PATCH') {
      const updated = { ...doctor, ...(body || {}) };
      if (updated.specialty) updated.specialization = updated.specialty;
      if (updated.specialization) updated.specialty = updated.specialization;
      saveDoctor(updated);
      return { data: updated };
    }
    return { data: doctor };
  }
  if (path === '/doctors' || path === '/doctors/') {
    return { data: getDoctors() };
  }

  // ---- Appointments ----
  if (/^\/appointments\/[^/]+$/.test(path) && (m === 'PATCH' || m === 'PUT')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[2]);
    const list = getAppointments();
    const idx = list.findIndex((a) => String(a.id) === id);
    if (idx < 0) return { status: 404, data: { detail: 'Appointment not found' } };
    const updated = { ...list[idx], ...(body || {}), id: list[idx].id };
    list[idx] = updated;
    writeJSON('smartcare_demo_appointments', list);
    return { data: updated };
  }
  if (path === '/appointments' && m === 'POST') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const list = getAppointments();
    const docs = getDoctors();
    const doc = docs.find((d) => String(d.id) === String(body?.doctor_id));
    const created = {
      id: `a${Date.now()}`,
      doctor_id: (doc?.name || 'Doctor').replace(/^Dr\.\s*/, ''),
      appointment_time: body?.appointment_time || new Date().toISOString(),
      reason: body?.reason || 'General consultation',
      type: body?.type || 'in-person',
      status: 'confirmed',
    };
    list.push(created);
    writeJSON('smartcare_demo_appointments', list);
    return { data: created };
  }
  if (path === '/appointments' && m === 'GET') {
    return { data: getAppointments() };
  }

  // ---- Patient dashboard ----
  if (path === '/patient/dashboard' && m === 'GET') {
    const upcoming = getAppointments()
      .filter((a) => a.status !== 'cancelled')
      .sort((a, b) => new Date(a.appointment_time).getTime() - new Date(b.appointment_time).getTime());
    const recent = getRecords().slice(-3).map((r) => ({
      title: r.visit_type || 'Visit',
      summary: 'Encrypted record - open Medical Records to decrypt.',
      created_at: r.created_at,
    }));
    return { data: { upcoming_appointments: upcoming, recent_records: recent } };
  }

  // ---- Medical records ----
  if (path === '/medical-records') {
    if (m === 'GET') return { data: getRecords() };
    if (m === 'POST') {
      const list = getRecords();
      const created = {
        id: `r${Date.now()}`,
        visit_type: body?.visit_type || 'General Checkup',
        created_at: new Date().toISOString(),
        patient_id: body?.patient_id || user?.id || '',
        chief_complaint: body?.chief_complaint || { cipher_text: '', iv: '' },
        diagnosis: body?.diagnosis || { cipher_text: '', iv: '' },
        notes: body?.notes,
      };
      list.push(created);
      writeJSON(KEY_RECORDS, list);
      return { data: created };
    }
  }

  // ---- Patients ----
  if (path === '/patients' && m === 'GET') {
    return { data: DEFAULT_PATIENTS };
  }

  // ---- Admin ----
  if (path === '/admin/stats' && m === 'GET') {
    const users = getUsers();
    const docs = getDoctors();
    const doctorUsers = users.filter((u) => u.role === 'doctor');
    const extraDoctors = doctorUsers.filter((u) => !docs.some((d) => String(d.id) === String(u.id) || String(d.email || '').toLowerCase() === u.email.toLowerCase())).length;
    return {
      data: {
        total_users: users.length,
        doctors: docs.length + extraDoctors,
        patients: DEFAULT_PATIENTS.length,
        appointments: getAppointments().length,
      },
    };
  }
  if (path === '/admin/users' && m === 'GET') {
    return { data: getUsers().map((u) => publicUser({ ...u, created_at: u.created_at || '2024-01-15T10:00:00Z' })) };
  }
  if (/^\/admin\/users\/[^/]+$/.test(path) && (m === 'PATCH' || m === 'PUT')) {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[3]);
    const target = getUsers().find((u) => String(u.id) === id);
    if (!target) return { status: 404, data: { detail: 'User not found' } };
    const nextRole = body?.role && ['patient', 'doctor', 'admin'].includes(body.role) ? body.role : target.role;
    if (String(user.id) === id && nextRole !== target.role) {
      return { status: 400, data: { detail: 'You cannot change your own role.' } };
    }
    const updated: DemoUser = { ...target, role: nextRole };
    if (body?.full_name) {
      updated.full_name = String(body.full_name);
      updated.name = String(body.full_name);
    }
    saveUser(updated);
    return { data: publicUser(updated) };
  }
  if (/^\/admin\/users\/[^/]+$/.test(path) && m === 'DELETE') {
    if (!user) return { status: 401, data: { detail: 'Not authenticated' } };
    const id = decodeURIComponent(path.split('/')[3]);
    const target = getUsers().find((u) => String(u.id) === id);
    if (!target) return { status: 404, data: { detail: 'User not found' } };
    if (String(user.id) === id) {
      return { status: 400, data: { detail: 'You cannot delete your own account.' } };
    }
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
      const response = {
        data: reply.data ?? { detail: 'Request failed' },
        status,
        statusText: status === 401 ? 'Unauthorized' : 'Error',
        headers: {},
        config,
        request: null,
      };
      throw new AxiosError(
        (reply.data && (reply.data.detail || reply.data.message)) || `Request failed with status ${status}`,
        status === 401 ? 'ERR_UNAUTHORIZED' : 'ERR_BAD_REQUEST',
        config,
        null,
        response as any,
      );
    }
    return {
      data: reply.data,
      status,
      statusText: 'OK',
      headers: {},
      config,
      request: null,
    };
  }

  // Unknown endpoint in demo mode: answer with an empty list for GET, or a clear error.
  if (method === 'GET') {
    return { data: [], status: 200, statusText: 'OK', headers: {}, config, request: null };
  }
  const response = {
    data: { detail: `Demo mode: ${method} ${url} is not available.` },
    status: 404,
    statusText: 'Not Found',
    headers: {},
    config,
    request: null,
  };
  throw new AxiosError(response.data.detail, 'ERR_BAD_REQUEST', config, null, response as any);
};

// Some pages call window.fetch directly with `${API_URL}/api/v1/...` paths.
// Intercept those too so demo mode works for profile and doctor profile pages.
export function installDemoFetch() {
  if (typeof window === 'undefined' || (window as any).__smartcareDemoFetch) return;
  (window as any).__smartcareDemoFetch = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: any, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : (input?.url || '');
    const method = (init?.method || 'GET').toUpperCase();
    const idx = url.indexOf('/api/v1');
    if (idx >= 0) {
      const path = url.slice(idx + '/api/v1'.length).split('?')[0] || '/';
      const token = localStorage.getItem('access_token');
      const reply = handle(method, path, parseBody(init?.body), token);
      if (reply) {
        return new Response(JSON.stringify(reply.data ?? {}), {
          status: reply.status ?? 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    return originalFetch(input, init);
  };
}
