import VisitSummary from './VisitSummary'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import api, { getAppointments } from '@/lib/api'

type Visit = {reason?:string,id:string,status:string,appointment_time:string,doctor_id:string,patient_id:string}

export default function AppointmentPage() {
  const {user} = useAuth()
  const doctor = user?.role === 'doctor'
  const schedule = useQuery<Visit[]>({queryKey:['schedule',user?.id],queryFn:getAppointments,gcTime:0,refetchInterval:30000})
  const change = useMutation({
    mutationFn:({id,status}:{id:string,status:string})=>api.patch('/appointments/'+encodeURIComponent(id),{status}),
    onSettled:()=>schedule.refetch()
  })
  const now = Date.now()
  const history = (v:Visit)=>['completed','cancelled','no_show'].includes(v.status)||Date.parse(v.appointment_time)+1800000<=now
  return <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
    <div className="mx-auto max-w-4xl">
      <Link to="/dashboard" className="text-teal-800">← Dashboard</Link>
      <div className="my-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">{doctor?'My schedule':'Appointments'}</h1>
        {!doctor && <Link to="/book-appointment" className="rounded-xl bg-teal-800 px-5 py-3 text-white">Book a visit</Link>}
      </div>
      {schedule.isLoading && <p>Loading appointments…</p>}
      {(schedule.isError||change.isError) && <p role="alert">Couldn’t update the schedule. <button onClick={()=>schedule.refetch()}>Retry</button></p>}
      {schedule.data && [false,true].map(past=>{
        const visits = schedule.data.filter(v=>history(v)===past)
        if(past) visits.reverse()
        return <section key={String(past)} className="mb-10 space-y-3">
          <h2 className="text-xl font-semibold">{past?'History':'Upcoming'}</h2>
          {!visits.length && <p>No appointments here yet.</p>}
          {visits.map(v=>{
            const update = (status:string)=>change.mutate({id:v.id,status})
            return <article data-visit={v.id} key={v.id} className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border bg-white p-6">
              <div><strong>{new Date(v.appointment_time).toLocaleString()}</strong>
                <p className="text-sm text-slate-600">{doctor?'Patient '+v.patient_id:'Doctor '+v.doctor_id}</p>
                <p className="capitalize text-teal-800">{v.status}</p>
                {v.status==='completed' && <VisitSummary id={v.id} doctor={doctor}/>}
                {v.reason && <details><summary>Patient intake</summary><p className="max-w-md whitespace-pre-line break-words">{v.reason}</p></details>}</div>
              <fieldset disabled={change.isPending} className="flex flex-wrap items-center gap-4">
                {!past && doctor && v.status!=='confirmed' && <button onClick={()=>update('confirmed')}>Confirm</button>}
                {!past && v.status==='confirmed' && <Link className="rounded-xl bg-teal-800 px-4 py-2 text-white" to={'/waiting-room?appointment='+encodeURIComponent(v.id)}>Join visit</Link>}
                {doctor && v.status==='confirmed' && Date.parse(v.appointment_time)<=now && <button onClick={()=>update('completed')}>Complete</button>}
                {!past && <button className="text-rose-800" onClick={()=>{if(window.confirm('Cancel this appointment?')) update('cancelled')}}>Cancel</button>}
              </fieldset>
            </article>
          })}
        </section>
      })}
    </div>
  </main>
}
