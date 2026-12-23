import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import api from '@/lib/api'

const labels = {reason:'Consultation reason', observations:'Symptoms and observations', assessment:'Clinical assessment', plan:'Treatment plan', follow_up:'Follow-up instructions'}
type Note = {author:string, created_at:string, fields:Record<string,string>}

export default function VisitSummary({id,doctor}:{id:string,doctor:boolean}) {
  const [open,toggle] = useState(false)
  const path = '/appointments/'+encodeURIComponent(id)+'/summary'
  const note = useQuery({queryKey:['summary',id],enabled:open,gcTime:0,queryFn:async()=> (await api.get<Note|null>(path)).data})
  const save = useMutation({mutationFn:async(form:FormData)=>api.post(path,Object.fromEntries(form)),onSuccess:()=>note.refetch()})
  return <details onToggle={e=>toggle(e.currentTarget.open)} className="mt-3 max-w-lg">
    <summary className="cursor-pointer font-semibold text-teal-800">Clinical summary</summary>
    {note.isLoading && <p>Loading summary…</p>}
    {(save.isError||note.isError) && <p role="alert">Unable to access this summary. Refresh and try again.</p>}
    {note.data ? <>
      {Object.entries(labels).map(([key,label])=><section key={key} className="my-3"><strong>{label}</strong><p className="whitespace-pre-wrap break-words">{note.data.fields[key]}</p></section>)}
      <p>Signed by {note.data.author} · {new Date(note.data.created_at).toLocaleString()}</p>
    </> : note.isSuccess && (doctor ? <form onSubmit={e=>{e.preventDefault();save.mutate(new FormData(e.currentTarget))}}>
      {Object.entries(labels).map(([key,label])=><label key={key} className="my-3 block">{label}<textarea name={key} maxLength={1500} required className="block w-full rounded-xl border p-3"/></label>)}
      <p>Signing makes this permanent and visible to the patient.</p>
      <button disabled={save.isPending} className="my-3 rounded-xl bg-teal-800 px-4 py-2 text-white">Sign and share</button>
    </form> : <p>Your clinician has not signed a summary yet.</p>)}
  </details>
}
