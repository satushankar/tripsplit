import { useState } from 'react'
import { Plus, ReceiptText } from 'lucide-react'
import { Button, Card, Empty, IconCircle, PillButton, SectionTitle } from './ui'
import ExpenseSheet from './ExpenseSheet'
import { fmt } from '../lib/money'
import { catOf, type ExpenseRow } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

export default function ExpensesTab(p: TabProps) {
  const { trip, expenses, members, meId } = p
  const [sheet, setSheet] = useState<{ edit: ExpenseRow | null } | null>(null)
  const name = (id: string) => id === meId ? 'You' : members.find(m => m.id === id)?.display_name ?? '?'
  const editable = trip.status === 'active'
  const cur = trip.currency
  const days = [...new Set(expenses.map(e => e.spent_on))]
  const total = expenses.reduce((a, e) => a + e.amount_minor, 0)
  const recent = [...expenses].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3)
  const myLine = (e: ExpenseRow) => {
    const mine = e.expense_splits.find(s => s.member_id === meId)?.share_minor ?? 0
    return e.paid_by === meId ? { t: 'You paid', c: 'text-pos' } : mine ? { t: 'You owe', c: 'text-neg' } : { t: 'Not involved', c: 'text-muted' }
  }

  return <div className="space-y-4">
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm text-muted">Trip total</p><p className="tabular text-[30px] font-semibold leading-tight">{fmt(total, cur)}</p></div>
        {editable && <PillButton onClick={() => setSheet({ edit: null })}>New Expense</PillButton>}
      </div>
      {recent.length > 0 && <>
        <p className="text-[15px] font-medium mt-5 mb-3">Recent</p>
        <div className="grid grid-cols-3 gap-2">{recent.map(e => {
          const c = catOf(e.category), l = myLine(e)
          return <button key={e.id} disabled={!editable} onClick={() => setSheet({ edit: e })} className="text-left rounded-[18px] bg-surface p-3 min-w-0">
            <IconCircle icon={c.icon} color={c.color} size={28} />
            <p className="text-xs truncate mt-2">{e.title}</p>
            <p className={`text-[11px] ${l.c}`}>{l.t}</p>
            <p className="tabular text-sm font-medium truncate">{fmt(e.amount_minor, cur)}</p>
          </button>
        })}</div>
      </>}
    </Card>

    {!expenses.length ? <Empty icon={ReceiptText} title="No expenses yet" text="Add the first one. Hotel bookings and tickets can go in before the trip."
      action={editable && <Button onClick={() => setSheet({ edit: null })}>Add expense</Button>} />
      : <Card className="!bg-surface !p-4 space-y-5">
        {days.map(d => {
          const list = expenses.filter(e => e.spent_on === d)
          return <section key={d}>
            <SectionTitle action={<span className="tabular text-sm text-muted">{fmt(list.reduce((a, e) => a + e.amount_minor, 0), cur)}</span>}>
              Day {dayNo(trip.start_date, d)} <span className="text-sm text-muted font-normal">· {new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
            </SectionTitle>
            <ul className="space-y-2">{list.map(e => {
              const c = catOf(e.category), l = myLine(e)
              return <li key={e.id}><button disabled={!editable} onClick={() => setSheet({ edit: e })}
                className="w-full text-left flex items-center gap-3 rounded-[18px] bg-card p-3 shadow-soft transition active:scale-[0.99] disabled:pointer-events-none">
                <IconCircle icon={c.icon} color={c.color} size={40} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium truncate">{e.title}</span>
                  <span className="block text-[11px] text-muted truncate">{e.is_planned && <span className="mr-1 rounded-full bg-accent px-1.5 text-ink">fixed</span>}{name(e.paid_by)} paid · {e.expense_splits.length} people</span>
                </span>
                <span className="text-right"><span className="tabular block text-[15px] font-medium">{fmt(e.amount_minor, cur)}</span>
                  <span className={`block text-[11px] ${l.c}`}>{l.t}</span></span>
              </button></li>
            })}</ul>
          </section>
        })}
      </Card>}

    {editable && <button onClick={() => setSheet({ edit: null })} aria-label="Add expense"
      className="sm:hidden fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 grid place-items-center size-14 rounded-full bg-ink text-white shadow-lg active:scale-95 transition">
      <Plus size={26} strokeWidth={1.75} /></button>}
    {sheet && <ExpenseSheet key={sheet.edit?.id ?? 'new'} {...p} open onClose={() => setSheet(null)} edit={sheet.edit} />}
  </div>
}

export const dayNo = (start: string, d: string) => Math.round((Date.parse(d) - Date.parse(start)) / 864e5) + 1
