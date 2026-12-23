import { describe, it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AppointmentPage from '@/pages/AppointmentPage'

const account = vi.hoisted(()=>({role:'patient',id:'p'}))
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:account})}))

function render(status:string) {
  const client = new QueryClient()
  client.setQueryData(['schedule',account.id],[{id:'visit1',status,appointment_time:new Date(Date.now()+60000).toISOString(),patient_id:'p',doctor_id:'d'}])
  return renderToStaticMarkup(<MemoryRouter><QueryClientProvider client={client}><AppointmentPage/></QueryClientProvider></MemoryRouter>)
}

describe('Visit actions',()=>{
  it('only links confirmed visits to their own waiting room',()=>{
    account.role='patient'
    expect(render('booked')).not.toContain('Join visit')
    expect(render('confirmed')).toContain('/waiting-room?appointment=visit1')
    expect(render('cancelled')).not.toContain('Join visit')
  })
  it('shows confirmation only to the doctor',()=>{
    account.role='patient'
    expect(render('booked')).not.toContain('>Confirm<')
    account.role='doctor'
    expect(render('booked')).toContain('>Confirm<')
  })
})
