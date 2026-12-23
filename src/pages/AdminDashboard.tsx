import { useMutation, useQuery } from '@tanstack/react-query'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import api from '@/lib/api'

type Account = {verification:string,id:string,full_name:string,role:string,is_active:boolean}
type Stats = {total_users:number,appointments:number,doctors:number,patients:number}

export default function AdminDashboard() {
  const review = useMutation({
    mutationFn: async ({id,decision}:{id:string,decision:string})=>api.post('/admin/doctors/'+encodeURIComponent(id)+'/review',{decision}),
    onSuccess:()=>users.refetch()
  })
  const stats = useQuery({queryKey:['admin','stats'],gcTime:0,queryFn:async()=> (await api.get<Stats>('/admin/stats')).data})
  const users = useQuery({queryKey:['admin','users'],gcTime:0,queryFn:async()=> (await api.get<Account[]>('/admin/users')).data})
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <Header/><div className="flex lg:pl-32"><Sidebar/>
      <main className="min-w-0 flex-1 space-y-7 p-6 md:p-10">
        <h1 className="text-3xl font-semibold">Administration</h1>
        {(stats.isLoading||users.isLoading) && <p>Loading account data…</p>}
        {review.isError && <p role="alert">Review failed. Refresh the account list.</p>}
        {(stats.isError||users.isError) && <p role="alert">Some data is unavailable. <button onClick={()=>{stats.refetch();users.refetch()}}>Retry</button></p>}
        {stats.data && <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Object.entries(stats.data).map(([name,count])=><div key={name} className="rounded-2xl border bg-white p-5">
            <span className="capitalize">{name.replace(/_/g,' ')}</span>
            <p className="text-3xl font-semibold text-teal-800">{count}</p>
          </div>)}
        </div>}
        <h2 className="text-xl font-semibold">Accounts</h2>
        <div className="divide-y rounded-2xl border bg-white px-5">
          {users.data?.map(u=><div key={u.id} className="grid gap-2 py-4 sm:grid-cols-3">
            <strong className="break-words">{u.full_name}</strong><span>{u.role}</span>
            <div>{u.role!=='doctor' ? (u.is_active?'Active':'Inactive') : <>
              <p>{u.verification}</p>
              {(u.verification==='pending'?['under_review']:u.verification==='under_review'?['verified','rejected']:[]).map(decision=>
                <button className="mr-3 font-medium text-teal-800" key={decision} disabled={review.isPending}
                  onClick={()=>{if(decision!=='verified'||window.confirm('Have you independently checked identity and current medical credentials?'))review.mutate({id:u.id,decision})}}>
                  {decision==='under_review'?'Start review':decision==='verified'?'Verify':'Reject'}
                </button>)}
            </>}</div>
          </div>)}
        </div>
      </main>
    </div>
  </div>
}
