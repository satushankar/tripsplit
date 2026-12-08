import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Avatar, Button, Chip, CtaButton, Input, Select, Sheet, cx } from './ui'
import { activeOn, exactSplitError, fmt, splitEqual, toMinor } from '../lib/money'
import { errText, myName, supabase } from '../lib/supabase'
import { localDay } from '../lib/rows'
import { log } from '../lib/useTrip'
import { CATEGORIES, type Category, type ExpenseRow } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

const span = (m: TabProps['members'][number]) => ({ id: m.id, joinedDay: m.joined_on, leftDay: m.left_on })

export default function ExpenseSheet({ open, onClose, edit, trip, members, meId, reload }: TabProps & { open: boolean; onClose: () => void; edit: ExpenseRow | null }) {
  const isAdmin = members.find(m => m.id === meId)?.role === 'admin'
  const defaultDay = (() => { const t = localDay(); return t < trip.start_date ? trip.start_date : t > trip.end_date ? trip.end_date : t })()
  const [amount, setAmount] = useState(edit ? String(edit.amount_minor / 100) : '')
  const [title, setTitle] = useState(edit?.title ?? '')
  const [category, setCategory] = useState<Category>(edit?.category ?? 'food')
  const [paidBy, setPaidBy] = useState(edit?.paid_by ?? meId)
  const [day, setDay] = useState(edit?.spent_on ?? defaultDay)
  const [type, setType] = useState<'equal' | 'exact'>(edit?.split_type ?? 'equal')
  const [planned, setPlanned] = useState(edit?.is_planned ?? false)
  const activeIds = (d: string) => members.filter(m => activeOn(span(m), d)).map(m => m.id)
  const [picked, setPicked] = useState<string[]>(edit ? edit.expense_splits.map(s => s.member_id) : activeIds(day))
  const [exact, setExact] = useState<Record<string, string>>(edit?.split_type === 'exact'
    ? Object.fromEntries(edit.expense_splits.map(s => [s.member_id, String(s.share_minor / 100)])) : {})
  const [busy, setBusy] = useState(false)

  const minor = toMinor(amount)
  const ordered = members.filter(m => picked.includes(m.id)).map(m => m.id) // stable order → deterministic rounding
  const splits = useMemo(() => type === 'equal'
    ? (minor > 0 && ordered.length ? splitEqual(minor, ordered) : [])
    : ordered.map(id => ({ memberId: id, share: toMinor(exact[id] ?? '') })), [type, minor, ordered.join(), exact]) // eslint-disable-line
  const problem = !(minor > 0) ? 'Enter an amount' : !title.trim() ? 'Add a title' : !ordered.length ? 'Pick at least one person'
    : type === 'exact' ? exactSplitError(minor, splits.map(s => ({ ...s, share: Number.isNaN(s.share) ? -1 : s.share }))) : null

  function changeDay(d: string) { setDay(d); if (!edit) setPicked(activeIds(d)) } // late-joiner default follows the date

  function toggle(id: string, inactive: boolean) {
    if (inactive && !isAdmin && !picked.includes(id)) return toast.info('Only the trip admin can add someone for a day they were not on the trip.')
    setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  }

  async function save() {
    if (problem) return toast.error(problem)
    setBusy(true)
    const { error } = await supabase.rpc('save_expense', { p: {
      id: edit?.id ?? '', version: edit?.version, trip_id: trip.id, title: title.trim(), amount_minor: minor, category,
      spent_on: day, paid_by: paidBy, split_type: type, is_planned: planned,
      splits: splits.map(s => ({ member_id: s.memberId, share_minor: s.share })) } })
    setBusy(false)
    if (error) { toast.error(errText(error)); if (error.code === '40001') { reload(); onClose() } return }
    log(trip.id, myName(), `${edit ? 'edited' : 'added'} ${title.trim()} (${fmt(minor, trip.currency)})`)
    toast.success(edit ? 'Expense updated' : 'Expense added'); onClose()
  }

  async function remove() {
    if (!edit || !confirm(`Delete "${edit.title}"?`)) return
    const { error } = await supabase.from('expenses').delete().eq('id', edit.id)
    if (error) return toast.error(errText(error))
    log(trip.id, myName(), `deleted ${edit.title}`); onClose()
  }

  const label = (t: string) => <p className="text-lg font-medium mb-3">{t}</p>
  return <Sheet open={open} onClose={onClose} title={edit ? 'Edit expense' : 'Add new expense'} tone="accent">
    <div className="space-y-6">
      <section>
        {label('Expense amount')}
        <div className="rounded-[28px] bg-card p-5 space-y-3">
          <label className="flex items-baseline gap-1">
            <span className="sr-only">Amount</span>
            <span className="text-2xl text-muted">{trip.currency === 'INR' ? '₹' : trip.currency}</span>
            <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder="0" autoFocus={!edit}
              className="tabular text-[34px] font-semibold w-full bg-transparent outline-none" />
          </label>
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="What was it? e.g. Dinner" maxLength={80} aria-label="Title" />
        </div>
      </section>

      <section>
        {label('Expense purpose')}
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
          {CATEGORIES.map(c => <Chip key={c.id} icon={c.icon} color={c.color} selected={category === c.id} role="radio" aria-checked={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</Chip>)}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <p className="text-lg font-medium">Split between</p>
          <div className="flex rounded-full bg-ink/10 p-1 text-xs font-medium">
            {(['equal', 'exact'] as const).map(t => <button key={t} type="button" onClick={() => setType(t)}
              className={cx('px-3 h-8 rounded-full transition', type === t ? 'bg-card shadow-soft' : '')}>{t === 'equal' ? 'Equally' : 'Exact'}</button>)}
          </div>
        </div>
        <ul className="rounded-[28px] bg-card p-2">
          {members.map(m => {
            const inactive = !activeOn(span(m), day)
            const on = picked.includes(m.id)
            const share = splits.find(s => s.memberId === m.id)?.share
            return <li key={m.id} className="flex items-center gap-3 px-2 py-2">
              <button type="button" onClick={() => toggle(m.id, inactive)} role="checkbox" aria-checked={on} aria-label={m.display_name}
                className={cx('relative rounded-full transition', on ? 'ring-[3px] ring-accent' : 'opacity-50')}>
                <Avatar name={m.display_name} dim={inactive && !on} />
                {on && <span className="absolute -right-0.5 -bottom-0.5 grid place-items-center size-4 rounded-full bg-ink text-white text-[9px]">✓</span>}
              </button>
              <span className="flex-1 min-w-0"><span className="block text-[15px] font-medium truncate">{m.id === meId ? 'You' : m.display_name}</span>
                {inactive && <span className="block text-[11px] text-neg">{m.joined_on > day ? `joined ${m.joined_on}` : `left ${m.left_on}`}{isAdmin ? ' · admin can include' : ''}</span>}</span>
              {on && (type === 'equal'
                ? <span className="tabular text-sm text-muted">{share != null ? fmt(share, trip.currency) : '—'}</span>
                : <Input value={exact[m.id] ?? ''} onChange={e => setExact(x => ({ ...x, [m.id]: e.target.value }))} inputMode="decimal" placeholder="0" className="!w-24 !h-10 text-right tabular" aria-label={`${m.display_name} share`} />)}
            </li>
          })}
        </ul>
        {type === 'exact' && minor > 0 && <p className="text-xs mt-2 tabular">
          Left to assign: {fmt(minor - splits.reduce((a, s) => a + (Number.isNaN(s.share) ? 0 : s.share), 0), trip.currency)}</p>}
      </section>

      <section className="rounded-[28px] bg-card p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5"><span className="text-xs text-muted">Paid by</span>
            <Select value={paidBy} onChange={e => setPaidBy(e.target.value)}>
              {members.map(m => <option key={m.id} value={m.id}>{m.id === meId ? 'You' : m.display_name}</option>)}</Select></label>
          <label className="block space-y-1.5"><span className="text-xs text-muted">Date</span>
            <Input type="date" value={day} onChange={e => changeDay(e.target.value)} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={planned} onChange={e => setPlanned(e.target.checked)} className="size-4 accent-[var(--color-ink)]" />
          Fixed / pre-booked cost (hotel, tickets, rental)</label>
      </section>

      <CtaButton onClick={save} disabled={busy}>{busy ? 'Saving…' : problem && minor > 0 && title ? problem : edit ? 'Save changes' : 'Add expense'}</CtaButton>
      {edit && <Button variant="danger" className="w-full" onClick={remove}>Delete expense</Button>}
    </div>
  </Sheet>
}
