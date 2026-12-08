import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Field, Input } from '../components/ui'
import { ensureSession, errText, myName, setMyName, supabase } from '../lib/supabase'

export default function Join() {
  const { code = '' } = useParams()
  const nav = useNavigate()
  const [name, setName] = useState(myName())
  const [busy, setBusy] = useState(false)

  async function join() {
    if (!name.trim()) return toast.error('Type your name first')
    setBusy(true)
    try {
      setMyName(name); await ensureSession()
      const { data, error } = await supabase.rpc('join_trip', { p_code: code, p_display_name: name.trim() })
      if (error) throw error
      nav(`/t/${data}`, { replace: true })
    } catch (e) { toast.error(errText(e)) } finally { setBusy(false) }
  }

  return <main className="mx-auto max-w-md px-5 py-16 space-y-6">
    <div className="text-5xl">🧳</div>
    <h1 className="text-3xl font-extrabold tracking-tight">You're invited to a trip</h1>
    <p className="text-muted">Join code <b className="tracking-widest text-ink">{code.toUpperCase()}</b>. You'll only share costs from the day you join.</p>
    <Field label="Your name"><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Neha" autoFocus maxLength={40} /></Field>
    <Button className="w-full" onClick={join} disabled={busy}>{busy ? 'Joining…' : 'Join trip'}</Button>
  </main>
}
