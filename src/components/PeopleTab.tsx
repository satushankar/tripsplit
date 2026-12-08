import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Share2 } from 'lucide-react'
import { Avatar, Button, Card, Field, Input, SectionTitle } from './ui'
import { errText, myName, setMyName, supabase } from '../lib/supabase'
import { localDay, updateRow } from '../lib/rows'
import { log } from '../lib/useTrip'
import type { Member } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

export default function PeopleTab({ trip, members, meId, activity, reload }: TabProps) {
  const me = members.find(m => m.id === meId)
  const isAdmin = me?.role === 'admin'
  const link = `${location.origin}/join/${trip.join_code}`
  const [leaving, setLeaving] = useState<Member | null>(null)

  async function share() {
    const data = { title: trip.name, text: `Join "${trip.name}" on TripSplit. Code ${trip.join_code}`, url: link }
    if (navigator.share) await navigator.share(data).catch(() => {})
    else { await navigator.clipboard.writeText(link); toast.success('Invite link copied') }
  }

  async function saveMe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const { error } = await supabase.rpc('update_me', { p_trip: trip.id, p_display_name: f.name.trim(), p_upi: f.upi })
    if (error) return toast.error(errText(error))
    setMyName(f.name); toast.success('Saved')
  }

  async function addPerson(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const { error } = await supabase.from('members').insert({ trip_id: trip.id, display_name: f.name.trim(), joined_on: f.joined, joined_at: new Date(f.joined + 'T12:00').toISOString() })
    if (error) return toast.error(errText(error))
    log(trip.id, myName(), `added ${f.name.trim()}`); form.reset()
  }

  async function setLeft(m: Member, day: string | null) {
    if (await updateRow('members', m, { left_on: day }, reload)) {
      log(trip.id, myName(), day ? `marked ${m.display_name} as left from ${day}` : `marked ${m.display_name} as back on the trip`); setLeaving(null)
    }
  }

  async function setStatus(status: 'active' | 'closed') {
    if (status === 'closed' && !confirm('Close the trip? Editing stops and the final settlement is shown.')) return
    if (await updateRow('trips', trip, { status }, reload)) log(trip.id, myName(), status === 'closed' ? 'closed the trip' : 'reopened the trip')
  }

  return <div className="space-y-4">
    <Card className="space-y-3 !bg-accent">
      <div className="flex items-center justify-between">
        <div><p className="text-sm">Join code</p><p className="text-[30px] font-semibold tracking-[0.2em]">{trip.join_code}</p></div>
        <Button onClick={share}><Share2 size={16} strokeWidth={1.75} /> Invite</Button>
      </div>
      <button className="w-full text-left text-xs truncate rounded-full bg-card/60 px-3 h-8" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied'))}>{link}</button>
    </Card>

    <Card className="!bg-surface !p-4">
      <SectionTitle>People · {members.length}</SectionTitle>
      <ul className="space-y-2">{members.map(m => <li key={m.id} className="rounded-[18px] bg-card p-3 shadow-soft">
        <div className="flex items-center gap-3">
          <Avatar name={m.display_name} dim={!!m.left_on} />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-medium truncate">{m.display_name}{m.id === meId && ' (you)'}
              {m.role === 'admin' && <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] align-middle">admin</span>}
              {!m.user_id && <span className="ml-1.5 text-[10px] text-muted">no app</span>}</span>
            <span className="block text-xs text-muted">joined {m.joined_on}{m.left_on ? ` · left ${m.left_on}` : ''}</span>
          </span>
          {isAdmin && m.id !== meId && <div className="flex gap-1">
            {m.user_id && m.role !== 'admin' && <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => updateRow('members', m, { role: 'admin' }, reload)}>Make admin</Button>}
            {m.left_on ? <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => setLeft(m, null)}>Undo left</Button>
              : <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => setLeaving(m)}>Mark left</Button>}
          </div>}
        </div>
        {leaving?.id === m.id && <form className="flex gap-2 mt-2" onSubmit={e => { e.preventDefault(); setLeft(m, new FormData(e.currentTarget).get('day') as string) }}>
          <Input name="day" type="date" required defaultValue={localDay()} min={m.joined_on} aria-label="Left from" />
          <Button>Not charged from this day</Button>
        </form>}
      </li>)}</ul>
    </Card>

    {isAdmin && trip.status === 'active' && <Card><form onSubmit={addPerson} className="space-y-2">
      <p className="text-lg font-medium">Add someone without the app</p>
      <div className="flex gap-2"><Input name="name" required placeholder="Name" maxLength={40} />
        <Input name="joined" type="date" required defaultValue={localDay()} className="!w-40" aria-label="Joined on" /></div>
      <Button variant="soft" className="w-full">Add person</Button>
    </form></Card>}

    {me && <Card><form onSubmit={saveMe} className="space-y-2">
      <p className="text-lg font-medium">Your profile</p>
      <Field label="Name"><Input name="name" defaultValue={me.display_name} required maxLength={40} /></Field>
      <Field label="UPI ID (so friends can pay you in one tap)"><Input name="upi" defaultValue={me.upi_id ?? ''} placeholder="name@okbank" /></Field>
      <Button variant="soft" className="w-full">Save</Button>
    </form></Card>}

    {isAdmin && <Card className="flex items-center justify-between gap-3">
      <span className="text-sm">{trip.status === 'active' ? 'Trip over? Close it to lock edits and get the final report.' : 'Trip is closed.'}</span>
      <Button variant={trip.status === 'active' ? 'primary' : 'soft'} onClick={() => setStatus(trip.status === 'active' ? 'closed' : 'active')}>
        {trip.status === 'active' ? 'Close trip' : 'Reopen'}</Button>
    </Card>}

    <Card><SectionTitle>Activity</SectionTitle>
      <ul className="space-y-2.5">{activity.map(a => <li key={a.id} className="text-sm flex gap-2"><Avatar name={a.actor} size={24} /><span><span className="font-medium">{a.actor}</span> {a.text}
        <span className="text-xs text-muted"> · {new Date(a.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></span></li>)}</ul>
    </Card>
  </div>
}
