import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { LiveKitRoom, PreJoin, VideoConference, LocalUserChoices } from '@livekit/components-react'
import '@livekit/components-styles'
import api from '@/lib/api'

export default function VideoCallPage() {
  const [params] = useSearchParams()
  const id = params.get('appointment')
  const navigate = useNavigate()
  const [session, setSession] = useState<{token:string,url:string,choices:LocalUserChoices}>()
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function join(choices: LocalUserChoices) {
    if (!id || busy) return
    setBusy(true)
    try {
      const {data} = await api.get('/video/token/' + encodeURIComponent(id))
      setSession({...data,choices})
    } catch {
      setError('Unable to join. Check your confirmed appointment and try again within 10 minutes of the start time.')
    } finally { setBusy(false) }
  }
  return <main data-lk-theme="default" className="min-h-screen bg-slate-950 p-5 text-center text-white">
    {!session ? <>
      <Link to="/appointments" className="text-teal-300">Back to appointments</Link>
      <h1 className="my-5 text-2xl">{id ? 'Check your camera and microphone' : 'Choose a confirmed appointment to join'}</h1>
      {error && <p role="alert">{error}</p>}
      {id && <PreJoin persistUserChoices={false} defaults={{username:'Participant'}} onSubmit={join} joinLabel={busy?'Connecting…':'Join visit'} />}
    </> : <LiveKitRoom style={{height:'92vh'}} token={session.token} serverUrl={session.url}
      audio={session.choices.audioEnabled && {deviceId:session.choices.audioDeviceId}}
      video={session.choices.videoEnabled && {deviceId:session.choices.videoDeviceId}}
      onDisconnected={()=>navigate('/appointments')} onError={()=>{setSession(undefined); setError('Connection failed. Please retry.')}}>
      <VideoConference />
    </LiveKitRoom>}
  </main>
}
