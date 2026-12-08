import { lazy, Suspense, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ChevronDown, ChevronUp, Map as MapIcon, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { Button, Card, CtaButton, Empty, Field, IconCircle, Input, PillButton, Select, Sheet, Skeleton } from './ui'
import { errText, myName, supabase } from '../lib/supabase'
import { fromLocalInput, geocode, shortDate, toLocalInput, updateRow } from '../lib/rows'
import { log } from '../lib/useTrip'
import { MODES, modeOf, type Mode, type Stop } from '../lib/types'
import type { TabProps } from '../lib/tabProps'
import Tips from './Tips'

const RouteMap = lazy(() => import('./RouteMap'))

type Draft = { stop?: Stop; position: number; withMode: boolean }

export default function RouteTab({ trip, stops, reload }: TabProps) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [tipsFor, setTipsFor] = useState<Stop | null>(null)
  const editable = trip.status === 'active'

  const posBetween = (i: number) => // position for a new stop inserted after index i (-1 = before first)
    i < 0 ? stops[0].position - 1 : i === stops.length - 1 ? stops[i].position + 1 : (stops[i].position + stops[i + 1].position) / 2

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const row = { name: f.name.trim(), arrive_at: fromLocalInput(f.arrive), depart_at: fromLocalInput(f.depart), notes: f.notes || null,
      mode_from_prev: (f.mode as Mode) || null }
    const renamed = !draft.stop || draft.stop.name !== row.name
    const geo = renamed ? await geocode(row.name) : null
    const withGeo = geo ? { ...row, ...geo } : row
    if (draft.stop) {
      if (await updateRow('stops', draft.stop, withGeo, reload)) setDraft(null)
    } else {
      const { error } = await supabase.from('stops').insert({ ...withGeo, trip_id: trip.id, position: draft.position })
      if (error) return toast.error(errText(error))
      log(trip.id, myName(), `added stop ${row.name}`); setDraft(null)
    }
  }

  async function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= stops.length) return
    // new position on the far side of the neighbour; only this one row changes
    const pos = dir === -1 ? (j === 0 ? stops[0].position - 1 : (stops[j - 1].position + stops[j].position) / 2)
      : (j === stops.length - 1 ? stops[j].position + 1 : (stops[j].position + stops[j + 1].position) / 2)
    const s = stops[i]
    if (await updateRow('stops', s, { position: pos, mode_from_prev: s.mode_from_prev ?? 'car' }, reload)) log(trip.id, myName(), `moved ${s.name}`)
  }

  async function remove(s: Stop) {
    if (!confirm(`Remove ${s.name} from the route?`)) return
    const { error } = await supabase.from('stops').delete().eq('id', s.id)
    if (error) return toast.error(errText(error))
    log(trip.id, myName(), `removed stop ${s.name}`)
  }

  const setMode = (s: Stop, mode: Mode) => updateRow('stops', s, { mode_from_prev: mode }, reload)

  if (!stops.length) return <Empty icon={MapIcon} title="No stops yet" text="Add where the trip starts."
    action={editable && <Button onClick={() => setDraft({ position: 1, withMode: false })}>Add first stop</Button>} />

  return <div className="space-y-4">
    <Card className="!p-2"><Suspense fallback={<Skeleton className="h-56" />}><RouteMap stops={stops} /></Suspense></Card>

    <ol className="relative">
      {stops.map((s, i) => <li key={s.id}>
        {i > 0 && <div className="flex items-center gap-2 pl-5 py-1.5">
          <span className="w-0.5 h-12 rounded-full bg-ink/10 mr-3" />
          <IconCircle icon={modeOf(s.mode_from_prev).icon} color={modeOf(s.mode_from_prev).color} size={32} />
          <Select aria-label={`Travel mode ${stops[i - 1].name} to ${s.name}`} value={s.mode_from_prev ?? 'car'} disabled={!editable}
            onChange={e => setMode(s, e.target.value as Mode)} className="!h-9 !w-auto !rounded-full !text-sm !bg-card shadow-soft !pr-3">
            {MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
          </Select>
          {editable && <button onClick={() => setDraft({ position: posBetween(i - 1), withMode: true })} className="text-xs font-medium rounded-full bg-accent px-3 h-8 active:scale-95 transition">+ Stop here</button>}
        </div>}
        <div className="flex gap-3 rounded-[18px] bg-card p-4 shadow-soft">
          <span className={`mt-1.5 size-3.5 shrink-0 rounded-full border-[3px] ${i === 0 || i === stops.length - 1 ? 'border-ink bg-accent' : 'border-ink'}`} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium">{s.name}</p>
            <p className="text-xs text-muted">
              {s.arrive_at && `Arrive ${shortDate(s.arrive_at)}`}{s.arrive_at && s.depart_at && ' · '}{s.depart_at && `Leave ${shortDate(s.depart_at)}`}
              {s.arrive_at && s.depart_at && ` · ${stay(s.arrive_at, s.depart_at)}`}
            </p>
            {s.notes && <p className="text-sm mt-1 text-ink/80">{s.notes}</p>}
            <div className="flex flex-wrap gap-1 mt-2 -ml-2">
              <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => setTipsFor(s)}><Sparkles size={14} strokeWidth={1.75} /> Tips</Button>
              {editable && <>
                <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => setDraft({ stop: s, position: s.position, withMode: i > 0 })}><Pencil size={14} strokeWidth={1.75} /> Edit</Button>
                <Button variant="ghost" className="!h-8 !px-2 text-xs" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.name} up`}><ChevronUp size={16} strokeWidth={1.75} /></Button>
                <Button variant="ghost" className="!h-8 !px-2 text-xs" disabled={i === stops.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.name} down`}><ChevronDown size={16} strokeWidth={1.75} /></Button>
                <Button variant="danger" className="!h-8 !px-2 text-xs" onClick={() => remove(s)} aria-label={`Remove ${s.name}`}><Trash2 size={14} strokeWidth={1.75} /></Button>
              </>}
            </div>
          </div>
        </div>
      </li>)}
    </ol>
    {editable && <div className="flex justify-center"><PillButton onClick={() => setDraft({ position: posBetween(stops.length - 1), withMode: true })}>Add stop at the end</PillButton></div>}

    <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.stop ? 'Edit stop' : 'Add stop'}>
      {draft && <form onSubmit={save} className="space-y-3">
        <Field label="Place"><Input name="name" required defaultValue={draft.stop?.name} placeholder="Ajmer" autoFocus maxLength={80} /></Field>
        {draft.withMode && <Field label="How you get here"><Select name="mode" defaultValue={draft.stop?.mode_from_prev ?? 'car'}>
          {MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</Select></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Arrive"><Input name="arrive" type="datetime-local" defaultValue={toLocalInput(draft.stop?.arrive_at ?? null)} /></Field>
          <Field label="Leave"><Input name="depart" type="datetime-local" defaultValue={toLocalInput(draft.stop?.depart_at ?? null)} /></Field>
        </div>
        <Field label="Notes"><Input name="notes" defaultValue={draft.stop?.notes ?? ''} placeholder="Hotel, tickets, plans…" /></Field>
        <CtaButton>Save stop</CtaButton>
      </form>}
    </Sheet>
    <Tips stop={tipsFor} next={tipsFor && stops[stops.indexOf(tipsFor) + 1]} onClose={() => setTipsFor(null)} />
  </div>
}

function stay(a: string, d: string) {
  const h = Math.round((new Date(d).getTime() - new Date(a).getTime()) / 36e5)
  return h < 0 ? 'check times' : h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h stay` : `${h}h stay`
}
