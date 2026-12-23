import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import api, { getDoctors, bookAppointment } from '@/lib/api'

type Doctor = {user_id:string,name:string,specialization?:string}

export default function AppointmentBookingPage() {
  const navigate = useNavigate()
  const [doctor, choose] = useState(new URLSearchParams(window.location.search).get('doctor')||'')
  const [day, change] = useState(new Date().toISOString().slice(0,10))
  const [time, select] = useState('')
  const [reason, describe] = useState('')
  const [onset, setOnset] = useState('')
  const [questions, setQuestions] = useState('')
  const doctors = useQuery<Doctor[]>({queryKey:['directory'],queryFn:getDoctors})
  const slots = useQuery<string[]>({
    queryKey:['slots',doctor,day], enabled:!!doctor && !!day, gcTime:0,
    queryFn:async()=> (await api.get('/appointments/availability',{params:{doctor_id:doctor,day}})).data
  })
  const booking = useMutation({
    mutationFn:()=>bookAppointment({doctor_id:doctor,appointment_time:time,reason:[reason && "Concern: "+reason,onset && "Onset: "+onset,questions && "Questions: "+questions].filter(Boolean).join("\n")}),
    onSuccess:()=>navigate('/appointments'),
    onError:()=>{select(''); slots.refetch()}
  })
  return <main className="min-h-screen bg-slate-50 px-5 py-12 text-slate-900">
    <section className="mx-auto max-w-xl space-y-6 rounded-3xl bg-white p-8 shadow-sm">
      <Link to="/appointments" className="text-teal-800">← Appointments</Link>
      <h1 className="text-3xl font-semibold">Book a video visit</h1>
      <label className="block">Doctor<select className="mt-2 w-full rounded-xl border p-3" value={doctor} onChange={e=>{choose(e.target.value);select('')}}>
        <option value="">{doctors.isLoading?'Loading…':'Choose a doctor'}</option>
        {doctors.data?.map(d=><option key={d.user_id} value={d.user_id}>{d.name} · {d.specialization}</option>)}
      </select></label>
      <label className="block">Date (UTC)<input className="mt-2 block w-full rounded-xl border p-3" type="date" value={day} onChange={e=>{change(e.target.value);select('')}}/></label>
      {slots.isFetching && <p>Checking availability…</p>}
      {slots.data?.length===0 && <p>No times available. Try another date.</p>}
      <div className="flex flex-wrap gap-2">{slots.data?.map(t=><button key={t} aria-pressed={time===t} className="rounded-xl border p-3 aria-pressed:bg-teal-800 aria-pressed:text-white" onClick={()=>select(t)}>{t.slice(11,16)} UTC</button>)}</div>
      <label className="block">What would you like to discuss? (optional)<textarea maxLength={850} className="mt-2 block w-full rounded-xl border p-3" value={reason} onChange={e=>describe(e.target.value)}/></label>
      <label className="block">When did it start? (optional)<input className="mt-2 block w-full rounded-xl border p-3" maxLength={150} value={onset} onChange={e=>setOnset(e.target.value)}/></label>
      <label className="block">Questions for your doctor (optional)<textarea className="mt-2 block w-full rounded-xl border p-3" maxLength={400} value={questions} onChange={e=>setQuestions(e.target.value)}/></label>
      {(doctors.isError || slots.isError || booking.isError) && <p role="alert">Unable to complete your request. Check availability and try again.</p>}
      <button disabled={!slots.data?.includes(time)||booking.isPending} className="rounded-xl bg-teal-800 px-6 py-3 text-white disabled:opacity-50" onClick={()=>booking.mutate()}>Request 30-minute visit</button>
    </section>
  </main>
}
