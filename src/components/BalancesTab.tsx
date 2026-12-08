import { Avatar, Card, IconCircle, SectionTitle } from './ui'
import Settlement from './Settlement'
import { fmt } from '../lib/money'
import { catOf } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

export default function BalancesTab(p: TabProps) {
  const { trip, members, net, meId, expenses, transfers } = p
  const cur = trip.currency
  const youOwe = transfers.filter(t => t.from === meId).reduce((a, t) => a + t.amount, 0)
  const owedToYou = transfers.filter(t => t.to === meId).reduce((a, t) => a + t.amount, 0)
  const total = expenses.reduce((a, e) => a + e.amount_minor, 0)
  const sorted = [...members].sort((a, b) => (net[b.id] ?? 0) - (net[a.id] ?? 0))

  return <div className="space-y-4">
    <Card>
      <p className="text-sm text-muted">Total trip spend</p>
      <p className="tabular text-[30px] font-semibold leading-tight">{fmt(total, cur)}</p>
      <div className="grid grid-cols-2 gap-3 mt-4">
        <div className="rounded-[18px] bg-accent p-4"><p className="text-sm">You owe</p><p className="tabular text-[22px] font-semibold">{fmt(youOwe, cur)}</p></div>
        <div className="rounded-[18px] bg-accent p-4"><p className="text-sm">Owed to you</p><p className="tabular text-[22px] font-semibold">{fmt(owedToYou, cur)}</p></div>
      </div>
    </Card>

    <Card className="!bg-surface">
      <SectionTitle>Group balances</SectionTitle>
      <ul className="space-y-2">{sorted.map(m => {
        const n = net[m.id] ?? 0
        const cats = [...new Set(expenses.filter(e => e.paid_by === m.id).map(e => e.category))]
        return <li key={m.id} className="flex items-center gap-3 rounded-[18px] bg-card p-3 shadow-soft">
          <Avatar name={m.display_name} dim={!!m.left_on} />
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-medium truncate">{m.id === meId ? 'You' : m.display_name}</p>
            {cats.length ? <div className="flex -space-x-1.5 mt-1">{cats.map(c => <IconCircle key={c} icon={catOf(c).icon} color={catOf(c).color} size={24} className="ring-2 ring-card" />)}</div>
              : <p className="text-[11px] text-muted">{m.left_on ? `left ${m.left_on}` : 'paid nothing yet'}</p>}
          </div>
          <div className="text-right">
            <p className="tabular text-[15px] font-medium">{fmt(Math.abs(n), cur)}</p>
            <p className={`text-[11px] ${n > 0 ? 'text-pos' : n < 0 ? 'text-neg' : 'text-muted'}`}>{n > 0 ? 'gets back' : n < 0 ? 'owes' : 'settled'}</p>
          </div>
        </li>
      })}</ul>
    </Card>
    <Settlement {...p} />
  </div>
}
