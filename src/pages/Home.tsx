import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, Card, Field, Input, Sheet, Skeleton } from '../components/ui'
import { ensureSession, errText, myName, setMyName, supabase } from '../lib/supabase'

type MyTrip = { trip_id: string; trips: { name: string; start_date: string; end_date: string; status: string } }

export default function Home() {
  const nav = useNavigate()
  const [name, setName] = useState(myName())
  const [trips, setTrips] = useState<MyTrip[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')

  useEffect(() => {
    ensureSession().then(u =>
      supabase.from('members').select('trip_id, trips(name, start_date, end_date, status)').eq('user_id', u.id)
        .then(({ data }) => setTrips((data ?? []) as unknown as MyTrip[])))
      .catch(e => { toast.error(errText(e)); setTrips([]) })
  }, [])

  const needName = () => { if (name.trim()) { setMyName(name); return false } toast.error('Type your name first'); return true }

  async function run(fn: () => PromiseLike<{ data: unknown; error: unknown }>) {
    if (needName()) return
    setBusy(true)
    try { await ensureSession(); const { data, error } = await fn(); if (error) throw error; nav(`/t/${data}`) }
    catch (e) { toast.error(errText(e)) } finally { setBusy(false) }
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    run(() => supabase.rpc('create_trip', { p_name: f.name, p_origin: f.origin, p_destination: f.destination, p_start: f.start, p_end: f.end, p_currency: f.currency, p_display_name: name.trim() }))
  }

  const today = new Date().toLocaleDateString('en-CA')
  return <main className="mx-auto max-w-md px-5 py-8 space-y-6">
    <header className="space-y-2">
      <p className="text-sm font-semibold text-accent">TripSplit</p>
      <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-tight">Plan the route.<br />Split the bills.<br />Stay friends.</h1>
      <p className="text-muted">Multi-stop trips, live shared expenses, and a fair settlement at the end.</p>
    </header>

    <Field label="Your name"><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Aman" maxLength={40} autoComplete="given-name" /></Field>

    <div className="grid grid-cols-2 gap-3">
      <Button onClick={() => !needName() && setCreating(true)}>＋ New trip</Button>
      <Button variant="soft" disabled={busy} onClick={() => run(() => supabase.rpc('create_demo_trip', { p_display_name: name.trim() }))}>✨ Try demo</Button>
    </div>

    <Card>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); run(() => supabase.rpc('join_trip', { p_code: code, p_display_name: name.trim() })) }}>
        <Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Join code e.g. 7K2QXA" maxLength={6} aria-label="Join code" className="uppercase tracking-widest" />
        <Button disabled={busy || code.length < 6}>Join</Button>
      </form>
    </Card>

    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted">Your trips</h2>
      {trips === null ? <><Skeleton className="h-16" /><Skeleton className="h-16" /></>
        : trips.length === 0 ? <p className="text-sm text-muted">No trips yet. Start one or try the demo.</p>
        : trips.map(t => <Link key={t.trip_id} to={`/t/${t.trip_id}`} className="flex items-center justify-between rounded-2xl bg-card border border-line p-4 hover:border-ink/20">
          <span><span className="font-semibold block">{t.trips.name}</span><span className="text-xs text-muted">{t.trips.start_date} → {t.trips.end_date}</span></span>
          <span className={`text-xs font-semibold rounded-full px-2 py-1 ${t.trips.status === 'closed' ? 'bg-ink/5 text-muted' : 'bg-pos/10 text-pos'}`}>{t.trips.status}</span>
        </Link>)}
    </section>

    <Sheet open={creating} onClose={() => setCreating(false)} title="New trip">
      <form onSubmit={create} className="space-y-3">
        <Field label="Trip name"><Input name="name" required maxLength={80} placeholder="Rajasthan Trip" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><Input name="origin" required placeholder="Delhi" /></Field>
          <Field label="To"><Input name="destination" required placeholder="Udaipur" /></Field>
          <Field label="Start"><Input name="start" type="date" required defaultValue={today} /></Field>
          <Field label="End"><Input name="end" type="date" required defaultValue={today} /></Field>
        </div>
        <Field label="Currency"><Input name="currency" defaultValue="INR" maxLength={3} className="uppercase" /></Field>
        <Button className="w-full" disabled={busy}>{busy ? 'Creating…' : 'Create trip'}</Button>
      </form>
    </Sheet>
  </main>
}
