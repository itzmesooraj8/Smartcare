import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, Eye, EyeOff, HeartPulse, Stethoscope, ShieldCheck, LockKeyhole } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import DemoWorkspace from './DemoWorkspace'

export default function LoginPage() {
  const {login} = useAuth()
  const [role,show] = useState('')
  const [visible,toggle] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  if(role) return <DemoWorkspace role={role} show={show}/>
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const result = await login(String(form.get('email')),String(form.get('password')),null)
      if(result.mfa_required) setError('A second authentication factor is required. Access is still locked.')
    } catch { setError('Sign-in failed. Check your credentials and connection, then try again.') }
    finally { setBusy(false) }
  }
  return <main className="grid min-h-screen bg-white font-sans text-[#102b41] lg:grid-cols-[46%_54%]">
    <section className="relative isolate flex flex-col justify-between overflow-hidden bg-[#092f40] px-7 py-6 text-white lg:p-14">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom_right,#117573,transparent_70%)]"/>
      <Link to="/" className="flex items-center gap-3 text-2xl font-semibold tracking-tight"><Activity className="rounded-xl bg-teal-300 p-2 text-slate-900" size={42}/> SmartCare</Link>
      <div className="hidden lg:block">
        <div className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[.2em] text-teal-200"><span className="h-px w-10 bg-teal-300"/> Virtual care</div>
        <h1 className="max-w-lg text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Care that fits<br/>into <span className="text-teal-200">your day.</span></h1>
        <p className="mt-6 max-w-sm text-lg leading-relaxed text-slate-200">Schedule a visit, meet your clinician and find your follow-up instructions in one place.</p>
        <svg viewBox="0 0 520 150" aria-hidden="true" className="mt-8 w-full">
          {Array.from({length:22},(_,i)=><path key={i} d={`M-10 ${90+i*2} Q95 ${20+i*3} 182 80 T346 ${62+i*3} T540 70`} stroke="#65e7d8" strokeOpacity=".24" fill="none"/>)}
          <path d="M0 91H120L140 74L158 98L186 20L218 133L242 76L260 91H440" stroke="#99f6e4" strokeWidth="3" fill="none" strokeLinejoin="round"/>
          <circle cx="440" cy="91" r="14" fill="#99f6e4" opacity=".2"/><circle cx="440" cy="91" r="6" fill="#99f6e4"/>
        </svg>
      </div>
      <p className="hidden items-center gap-2 text-sm text-teal-100 lg:flex"><LockKeyhole size={16}/> Private account access</p>
    </section>
    <section className="mx-auto flex w-full max-w-[510px] flex-col justify-center px-6 py-10 sm:px-10">
      <h2 className="text-4xl font-semibold tracking-tight">Welcome back</h2>
      <p className="mt-3 text-slate-600">Sign in to your SmartCare account.</p>
      <form onSubmit={submit} className="my-7 space-y-5">
        <label className="block text-sm font-medium">Email address<input type="email" name="email" autoComplete="email" required placeholder="you@example.com" className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3.5 outline-teal-700"/></label>
        <div className="relative"><label className="block text-sm font-medium">Password<input type={visible?'text':'password'} name="password" autoComplete="current-password" required placeholder="Enter your password" className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3.5 pr-12 outline-teal-700"/></label>
          <button type="button" aria-label={visible?'Hide password':'Show password'} className="absolute bottom-3.5 right-4 text-slate-500" onClick={()=>toggle(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button>
        </div>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-xl bg-teal-800 py-3.5 font-semibold text-white hover:bg-teal-900">{busy?'Signing in…':'Sign in'} <ArrowRight size={18}/></button>
      </form>
      <p className="text-center text-sm">New to SmartCare? <Link className="font-semibold text-teal-800" to="/register">Create an account</Link></p>
      <div className="mt-9 border-t pt-6">
        <h3 className="font-semibold">Explore a demo</h3><p className="mt-1 text-sm text-slate-600">Instant preview with fictional data. No sign-in needed.</p>
        <div className="mt-4 grid grid-cols-3 gap-3">{[HeartPulse,Stethoscope,ShieldCheck].map((Icon,i)=>{
          const name=['Patient','Doctor','Admin'][i]
          return <button key={name} disabled={busy} onClick={()=>show(name)} className="flex flex-col items-center gap-2 rounded-xl border border-teal-100 bg-teal-50/60 py-4 text-sm font-semibold text-teal-900 transition hover:border-teal-600 hover:bg-teal-50"><Icon size={23}/>{name}</button>
        })}</div>
      </div>
    </section>
  </main>
}
