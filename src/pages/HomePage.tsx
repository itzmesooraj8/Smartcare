import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, Video, FolderHeart } from 'lucide-react'
import { Navbar } from '@/components/ui/mini-navbar'

export default function HomePage() {
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <Navbar />
    <main className="mx-auto max-w-6xl px-6 pb-16 pt-32">
      <section className="grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="mb-6 font-semibold text-teal-800">SmartCare / Telehealth</p>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight md:text-7xl">Your next visit,<br /><span className="text-teal-700">from home.</span></h1>
          <p className="my-7 max-w-md text-lg leading-8 text-slate-600">Choose a doctor, find a time and join your video visit from the same place.</p>
          <Link className="inline-flex items-center gap-4 rounded-xl bg-teal-800 px-6 py-4 font-semibold text-white hover:bg-teal-900" to="/book-appointment">Book a visit <ArrowUpRight /></Link>
        </div>
        <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
          <h2 className="mb-4 text-2xl font-semibold">Your care tools</h2>
          {[
            {icon:CalendarDays, title:'Appointments', detail:'View your schedule or cancel a visit', to:'/appointments'},
            {icon:Video, title:'Video visits', detail:'Join from a confirmed appointment', to:'/appointments'},
            {icon:FolderHeart, title:'Medical records', detail:'Open your document library', to:'/patient/medical-records'}
          ].map(({icon:Icon,title,detail,to}) => <Link key={title} to={to} className="flex items-center gap-4 border-t border-white/15 py-6 hover:text-teal-200">
            <Icon className="shrink-0 text-teal-300"/><div>{title}<p className="mt-1 text-sm text-slate-300">{detail}</p></div>
          </Link>)}
        </div>
      </section>
    </main>
  </div>
}
