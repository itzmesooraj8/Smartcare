import { useQuery } from '@tanstack/react-query'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import api from '@/lib/api'

type Account = {id:string,full_name:string,role:string,is_active:boolean}
type Stats = {total_users:number,appointments:number,doctors:number,patients:number}

export default function AdminDashboard() {
  const stats = useQuery({queryKey:['admin','stats'],gcTime:0,queryFn:async()=> (await api.get<Stats>('/admin/stats')).data})
  const users = useQuery({queryKey:['admin','users'],gcTime:0,queryFn:async()=> (await api.get<Account[]>('/admin/users')).data})
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <Header/><div className="flex"><Sidebar/>
      <main className="min-w-0 flex-1 space-y-7 p-6 md:p-10">
        <h1 className="text-3xl font-semibold">Administration</h1>
        {(stats.isLoading||users.isLoading) && <p>Loading account data…</p>}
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
            <span>{u.is_active?'Active':'Inactive'}</span>
          </div>)}
        </div>
      </main>
    </div>
  </div>
}
