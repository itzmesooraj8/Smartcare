import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { getDoctors } from '@/lib/api'

type Doctor = {id:number,user_id:string,name:string,specialization:string,bio?:string}

export default function DoctorProfilePage() {
  const {id} = useParams()
  const directory = useQuery<Doctor[]>({queryKey:['directory'],queryFn:getDoctors})
  const doctor = directory.data?.find(d=>d.user_id===id || String(d.id)===id)
  return <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
    <div className="mx-auto max-w-xl space-y-6 py-12">
      <Link to="/doctors" className="text-teal-800">Back to doctors</Link>
      {directory.isLoading ? <p>Loading profile…</p> : !doctor ? <p role="alert">This profile is unavailable.</p> :
        <article className="space-y-5 rounded-3xl border bg-white p-8 shadow-sm">
          <p className="flex gap-2 text-teal-800"><ShieldCheck/>Verified clinician</p>
          <h1 className="text-3xl font-semibold">{doctor.name}</h1>
          <p>{doctor.specialization}</p><p>{doctor.bio}</p>
          <Link className="inline-block rounded-xl bg-teal-800 px-6 py-3 text-white" to={'/book-appointment?doctor='+encodeURIComponent(doctor.user_id)}>See available times</Link>
        </article>}
    </div>
  </main>
}
