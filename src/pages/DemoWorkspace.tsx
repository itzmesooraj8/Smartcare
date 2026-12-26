import { useState } from 'react'
import { Activity, CalendarDays, CheckCircle2, ClipboardList } from 'lucide-react'

type Status = 'Available' | 'Requested' | 'Confirmed' | 'Completed'
const roles = ['Patient', 'Doctor', 'Admin'] as const
const slots = ['10:00', '11:30', '14:00']
const stages: Record<Status, string> = {
  Available: 'Pick a time as the patient and request a visit.',
  Requested: 'Switch to Doctor to review and confirm the request.',
  Confirmed: 'Complete the example visit as the doctor.',
  Completed: 'Switch back to Patient to read the example visit summary.',
}

export default function DemoWorkspace({role, show, resetLabel = 'Exit demo'}: {
  role: string
  show: (role: string) => void
  resetLabel?: string
}) {
  const [verified, verify] = useState(false)
  const [status, change] = useState<Status>('Available')
  const [slot, pick] = useState(slots[0])
  const patient = role === 'Patient'
  const admin = role === 'Admin'

  const action = patient
    ? status === 'Available' ? 'Book visit' : 'Cancel visit'
    : status === 'Available' ? 'Try patient booking' : status === 'Requested' ? 'Confirm visit' : 'Complete visit'

  function update() {
    if (patient) change(status === 'Available' ? 'Requested' : 'Available')
    else if (status === 'Available') show('Patient')
    else change(status === 'Requested' ? 'Confirmed' : 'Completed')
  }

  return <main className="min-h-screen bg-[#f2f7f8] text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3 bg-[#092f40] px-5 py-5 text-white md:px-14">
      <strong className="flex items-center gap-2 text-xl"><Activity aria-hidden="true" className="text-teal-300"/>SmartCare</strong>
      <button type="button" className="rounded-lg border border-teal-200/40 px-3 py-2 text-sm hover:bg-white/10" onClick={() => show('')}>{resetLabel}</button>
    </header>
    <div className="mx-auto max-w-4xl space-y-6 px-5 py-9 md:py-12">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-800">Portfolio demo · Fictional data</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">From booking to follow-up</h1>
        <p className="max-w-xl text-slate-700">Follow a virtual visit from both sides. No login, live call, or real patient records.</p>
      </div>
      <nav aria-label="Demo workspaces" className="flex flex-wrap gap-2">
        {roles.map(r => <button type="button" key={r} aria-pressed={r === role} className="rounded-full border border-teal-900/15 bg-white px-4 py-2 text-sm font-medium aria-pressed:border-teal-800 aria-pressed:bg-teal-800 aria-pressed:text-white" onClick={() => show(r)}>{r}</button>)}
      </nav>
      <section aria-label={role + ' workspace'} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {admin ? <>
          <h2 className="text-2xl font-semibold">Doctor verification</h2>
          <p role="status">Jordan Lee · General practice · {verified ? 'Verified' : 'Under review'}</p>
          <p className="text-sm text-slate-600">This separate example shows how a reviewer records a decision. It does not check real credentials.</p>
          <button type="button" className="rounded-xl bg-teal-800 px-5 py-3 font-medium text-white" onClick={() => verify(!verified)}>{verified ? 'Reset example' : 'Verify sample doctor'}</button>
        </> : <>
          <p className="flex items-center gap-2 text-sm font-semibold text-teal-800"><CalendarDays aria-hidden="true" size={20}/>Tomorrow · Video consultation (simulated)</p>
          <h2 className="text-2xl font-semibold">{patient ? 'Dr. Alex Chen' : 'Sam Rivera'} · {slot}</h2>
          <p role="status" className="flex items-center gap-2 font-medium"><CheckCircle2 aria-hidden="true" size={18}/>{status}</p>
          {patient && status === 'Available' && <div className="flex flex-wrap gap-3" role="group" aria-label="Example visit times">
            {slots.map(t => <button type="button" key={t} aria-pressed={slot === t} className="rounded-lg border px-4 py-2 aria-pressed:border-teal-800 aria-pressed:bg-teal-100" onClick={() => pick(t)}>{t}</button>)}
          </div>}
          {status !== 'Completed' && <button type="button" className="rounded-xl bg-teal-800 px-6 py-3 font-medium text-white" onClick={update}>{action}</button>}
          {status === 'Completed' && patient && <details className="rounded-xl border border-teal-900/15 bg-teal-50 p-4">
            <summary className="cursor-pointer font-semibold text-teal-900">Open example visit summary</summary>
            <p className="mt-3 flex items-start gap-2 text-sm text-slate-700"><ClipboardList aria-hidden="true" size={18}/>Fictional note: Follow-up visit completed. Review the care plan with your clinician.</p>
          </details>}
          <p className="border-t pt-4 text-sm text-slate-600">{status === 'Completed' && patient ? 'You’ve completed the example workflow.' : stages[status]}</p>
        </>}
      </section>
      <p className="text-sm text-slate-600">This preview runs entirely in your browser. Switching roles keeps the example visit; restarting clears it.</p>
    </div>
  </main>
}
