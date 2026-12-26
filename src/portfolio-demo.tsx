import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import DemoWorkspace from './pages/DemoWorkspace'
import './index.css'

function PortfolioDemo() {
  const [role, setRole] = useState('Patient')
  const [session, setSession] = useState(0)

  function show(nextRole: string) {
    if (nextRole) {
      setRole(nextRole)
    } else {
      setRole('Patient')
      setSession(previous => previous + 1)
    }
  }

  return <DemoWorkspace key={session} role={role} show={show} resetLabel="Restart demo" />
}

createRoot(document.getElementById('root')!).render(<PortfolioDemo />)
