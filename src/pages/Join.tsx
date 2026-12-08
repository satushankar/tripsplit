import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Luggage } from 'lucide-react'
import { Card, CtaButton, Field, IconCircle, Input } from '../components/ui'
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

  return <main className="mx-auto max-w-md px-4 py-10"><Card className="space-y-5">
    <IconCircle icon={Luggage} color="bg-accent" size={64} />
    <h1 className="text-[30px] leading-tight font-semibold">You're invited to a trip</h1>
    <p className="text-muted">Join code <b className="tracking-widest text-ink">{code.toUpperCase()}</b>. You'll only share costs from the day you join.</p>
    <Field label="Your name"><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Neha" autoFocus maxLength={40} /></Field>
    <CtaButton onClick={join} disabled={busy}>{busy ? 'Joining…' : 'Join trip'}</CtaButton>
  </Card></main>
}
