import { useState } from 'react'
import { Activity, CalendarDays, CheckCircle2 } from 'lucide-react'

export default function DemoWorkspace({role,show}:{role:string,show:(role:string)=>void}) {
  const [verified,verify] = useState(false)
  const [status,change] = useState('Available')
  const [slot,pick] = useState('10:00')
  const patient = role==='Patient'
  return <main className="min-h-screen bg-[#f2f7f8] text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-4 bg-[#092f40] px-6 py-5 text-white md:px-14">
      <strong className="flex items-center gap-2 text-xl"><Activity className="text-teal-300"/>SmartCare</strong>
      <span className="text-sm text-teal-100">Demo · Fictional data · Offline</span>
      <button onClick={()=>show('')}>Exit demo</button>
    </header>
    <div className="mx-auto max-w-4xl space-y-7 px-5 py-10">
      <nav className="flex gap-2">{['Patient','Doctor','Admin'].map(r=><button key={r} aria-pressed={r===role} className="rounded-full px-4 py-2 aria-pressed:bg-teal-800 aria-pressed:text-white" onClick={()=>show(r)}>{r}</button>)}</nav>
      <h1 className="text-4xl font-semibold tracking-tight">{role} workspace</h1>
      <section className="space-y-5 rounded-3xl border bg-white p-7 shadow-sm">
        {role==='Admin'?<>
          <h2 className="text-xl font-semibold">Doctor verification</h2>
          <p>Jordan Lee · General practice · {verified?'Verified':'Under review'}</p>
          <button className="rounded-xl bg-teal-800 px-5 py-3 text-white" onClick={()=>verify(!verified)}>{verified?'Reset example':'Verify sample doctor'}</button>
        </>:<>
          <p className="flex items-center gap-2 font-semibold text-teal-800"><CalendarDays size={20}/>Tomorrow · Video consultation</p>
          <h2 className="text-2xl font-semibold">{patient?'Dr. Alex Chen':'Sam Rivera'} · {slot}</h2>
          <p className="flex items-center gap-2"><CheckCircle2 size={18}/>{status}</p>
          {patient && status==='Available' && <div className="flex flex-wrap gap-3">{['10:00','11:30','14:00'].map(t=><button key={t} aria-pressed={slot===t} className="rounded-lg border px-4 py-2 aria-pressed:bg-teal-100" onClick={()=>pick(t)}>{t}</button>)}</div>}
          {status!=='Completed' && <button className="rounded-xl bg-teal-800 px-6 py-3 text-white" onClick={()=>{
            if(patient)change(status==='Available'?'Requested':'Available')
            else if(status==='Available')show('Patient')
            else change(status==='Requested'?'Confirmed':'Completed')
          }}>{patient?(status==='Available'?'Book visit':'Cancel visit'):(status==='Available'?'Try patient booking':status==='Requested'?'Confirm visit':'Complete visit')}</button>}
          {status==='Completed' && <p>Example summary · Follow-up visit completed. Review the care plan with your clinician.</p>}
        </>}
      </section>
      <p className="text-sm text-slate-600">Switch roles to explore the sample workflow. Changes reset when you exit. Live calls and real records are unavailable in this preview.</p>
    </div>
  </main>
}
