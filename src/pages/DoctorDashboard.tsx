import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

const days = ['mon','tue','wed','thu','fri','sat','sun']
type Hours = Record<string,[string,string]>

export default function DoctorDashboard() {
  const {user} = useAuth()
  const hours = useQuery({queryKey:['hours',user?.id],gcTime:0,refetchOnWindowFocus:false,
    queryFn:async()=> (await api.get<Hours>('/doctors/hours')).data})
  const save = useMutation({mutationFn:async(form:FormData)=>{
    const availability:Hours = {}
    for(const day of days) {
      const start = String(form.get(day+'Start')||'')
      const end = String(form.get(day+'End')||'')
      if(!start&&!end) continue
      if(!start||!end||start>=end) throw new Error('Invalid hours')
      availability[day]=[start,end]
    }
    await api.put('/doctors/profile',{availability})
  }})
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <Header/><div className="flex lg:pl-72"><Sidebar/>
      <main className="mx-auto w-full max-w-4xl space-y-7 p-5 md:p-10">
        <h1 className="text-3xl font-semibold">Doctor workspace</h1>
        <nav className="flex flex-wrap gap-5 font-medium text-teal-800">
          <Link to="/appointments">Manage visits →</Link><Link to="/patients">Patients</Link><Link to="/doctor/messages">Messages</Link>
        </nav>
        <form className="space-y-4 rounded-2xl border bg-white p-5" onChange={()=>save.reset()} onSubmit={e=>{e.preventDefault();save.mutate(new FormData(e.currentTarget))}}>
          <h2 className="text-xl font-semibold">Weekly video hours (UTC)</h2>
          <p>Visits last 30 minutes. Leave both times empty for days off. Existing visits stay scheduled.</p>
          {hours.isLoading && <p>Loading hours…</p>}
          {hours.isError && <p role="alert">Unable to load hours.</p>}
          {hours.data && days.map(day=><div key={day} className="flex flex-wrap items-center gap-3">
            <strong className="w-12 capitalize">{day}</strong>
            {['Start','End'].map((field,i)=><input className="rounded-lg border p-2" key={field} type="time" step={1800} name={day+field} aria-label={day+' '+field} defaultValue={hours.data[day]?.[i]||''}/>)}
          </div>)}
          <button disabled={!hours.data||save.isPending} className="rounded-xl bg-teal-800 px-5 py-3 text-white">Save hours</button>
          {save.isSuccess && <p role="status">Hours saved.</p>}
          {save.isError && <p role="alert">Couldn’t save. Check that each day has a start and a later end.</p>}
        </form>
      </main>
    </div>
  </div>
}
