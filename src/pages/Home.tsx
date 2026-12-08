import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronRight, Sparkles } from 'lucide-react'
import { Avatar, Button, Card, CtaButton, Field, Input, PillButton, SectionTitle, Sheet, Skeleton } from '../components/ui'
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
  return <main className="mx-auto max-w-md px-4 py-5 space-y-4">
    <header className="flex items-center justify-between">
      <span className="flex items-center gap-2"><Avatar name={name || 'T'} /><span className="text-lg font-medium">TripSplit</span></span>
      <PillButton onClick={() => !needName() && setCreating(true)}>New trip</PillButton>
    </header>
    <Card>
      <h1 className="text-[30px] leading-tight font-semibold">Plan the route.<br />Split the bills.</h1>
      <p className="text-sm text-muted mt-2">Multi-stop trips, live shared expenses, and a fair settlement at the end.</p>
      <div className="mt-4"><Field label="Your name"><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Aman" maxLength={40} autoComplete="given-name" /></Field></div>
      <button disabled={busy} onClick={() => run(() => supabase.rpc('create_demo_trip', { p_display_name: name.trim() }))}
        className="mt-4 w-full text-left rounded-[18px] bg-accent p-4 flex items-center gap-3 active:scale-[0.98] transition disabled:opacity-60">
        <span className="grid place-items-center size-11 rounded-full bg-ink text-white"><Sparkles size={20} strokeWidth={1.75} /></span>
        <span className="flex-1"><span className="block font-medium">Try the demo trip</span><span className="block text-xs">Rajasthan · 4 friends · late joiner</span></span>
        <ChevronRight size={20} strokeWidth={1.75} />
      </button>
    </Card>

    <Card>
      <p className="font-medium mb-3">Have a join code?</p>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); run(() => supabase.rpc('join_trip', { p_code: code, p_display_name: name.trim() })) }}>
        <Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="e.g. 7K2QXA" maxLength={6} aria-label="Join code" className="uppercase tracking-[0.2em] placeholder:tracking-normal placeholder:normal-case" />
        <Button disabled={busy || code.length < 6}>Join</Button>
      </form>
    </Card>

    <section className="space-y-2">
      <SectionTitle>Your trips</SectionTitle>
      {trips === null ? <><Skeleton className="h-16 !bg-card" /><Skeleton className="h-16 !bg-card" /></>
        : trips.length === 0 ? <p className="text-sm text-muted">No trips yet. Start one or try the demo.</p>
        : trips.map(t => <Link key={t.trip_id} to={`/t/${t.trip_id}`} className="flex items-center gap-3 rounded-[18px] bg-card p-3 shadow-soft active:scale-[0.99] transition">
          <Avatar name={t.trips.name} />
          <span className="flex-1 min-w-0"><span className="text-[15px] font-medium block truncate">{t.trips.name}</span><span className="text-xs text-muted">{t.trips.start_date} → {t.trips.end_date}</span></span>
          <span className={`text-[11px] rounded-full px-2.5 py-1 ${t.trips.status === 'closed' ? 'bg-surface text-muted' : 'bg-accent'}`}>{t.trips.status}</span>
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
        <CtaButton disabled={busy}>{busy ? 'Creating…' : 'Create trip'}</CtaButton>
      </form>
    </Sheet>
  </main>
}
