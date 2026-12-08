import { useState } from 'react'
import { Button, Empty } from './ui'
import ExpenseSheet from './ExpenseSheet'
import { fmt } from '../lib/money'
import { CATEGORIES, type ExpenseRow } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

export default function ExpensesTab(p: TabProps) {
  const { trip, expenses, members, meId } = p
  const [sheet, setSheet] = useState<{ edit: ExpenseRow | null } | null>(null)
  const name = (id: string) => id === meId ? 'You' : members.find(m => m.id === id)?.display_name ?? '?'
  const editable = trip.status === 'active'
  const days = [...new Set(expenses.map(e => e.spent_on))]
  const total = expenses.reduce((a, e) => a + e.amount_minor, 0)

  return <div className="space-y-5">
    <div className="flex items-end justify-between">
      <div><p className="text-xs text-muted">Trip total</p><p className="tabular text-3xl font-extrabold">{fmt(total, trip.currency)}</p></div>
      {editable && <Button onClick={() => setSheet({ edit: null })} className="hidden sm:inline-flex">＋ Add expense</Button>}
    </div>

    {!expenses.length ? <Empty icon="🧾" title="No expenses yet" text="Add the first one. Hotel bookings and tickets can go in before the trip."
      action={editable && <Button onClick={() => setSheet({ edit: null })}>Add expense</Button>} />
      : days.map(d => {
        const list = expenses.filter(e => e.spent_on === d)
        return <section key={d}>
          <h3 className="flex justify-between text-xs font-semibold text-muted mb-2">
            <span>{new Date(d + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · Day {dayNo(trip.start_date, d)}</span>
            <span className="tabular">{fmt(list.reduce((a, e) => a + e.amount_minor, 0), trip.currency)}</span></h3>
          <ul className="space-y-2">{list.map(e => {
            const mine = e.expense_splits.find(s => s.member_id === meId)?.share_minor ?? 0
            return <li key={e.id}><button disabled={!editable} onClick={() => setSheet({ edit: e })}
              className="w-full text-left flex items-center gap-3 rounded-2xl bg-card border border-line p-3 hover:border-ink/20 disabled:pointer-events-none">
              <span className="size-10 grid place-items-center rounded-xl bg-ink/5 text-lg">{CATEGORIES.find(c => c.id === e.category)?.icon}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold truncate">{e.title}{e.is_planned && <span className="ml-1.5 text-[10px] font-bold uppercase text-accent">fixed</span>}</span>
                <span className="block text-xs text-muted truncate">{name(e.paid_by)} paid · split {e.expense_splits.length} ways</span>
              </span>
              <span className="text-right"><span className="tabular block font-semibold">{fmt(e.amount_minor, trip.currency)}</span>
                <span className="tabular block text-[11px] text-muted">{mine ? `your share ${fmt(mine, trip.currency)}` : 'not involved'}</span></span>
            </button></li>
          })}</ul>
        </section>
      })}

    {editable && <button onClick={() => setSheet({ edit: null })} aria-label="Add expense"
      className="sm:hidden fixed right-5 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full bg-accent text-accent-ink text-3xl shadow-lg shadow-accent/30 active:scale-95 transition">＋</button>}
    {sheet && <ExpenseSheet key={sheet.edit?.id ?? 'new'} {...p} open onClose={() => setSheet(null)} edit={sheet.edit} />}
  </div>
}

export const dayNo = (start: string, d: string) => Math.round((Date.parse(d) - Date.parse(start)) / 864e5) + 1
