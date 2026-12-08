import { Avatar, Card } from './ui'
import Settlement from './Settlement'
import { fmt } from '../lib/money'
import type { TabProps } from '../lib/tabProps'

export default function BalancesTab(p: TabProps) {
  const { trip, members, net, meId, expenses } = p
  const paid = (id: string) => expenses.filter(e => e.paid_by === id).reduce((a, e) => a + e.amount_minor, 0)
  const mine = net[meId] ?? 0
  const sorted = [...members].sort((a, b) => (net[b.id] ?? 0) - (net[a.id] ?? 0))
  return <div className="space-y-4">
    <Card className={mine > 0 ? 'bg-pos/5 border-pos/20' : mine < 0 ? 'bg-neg/5 border-neg/20' : ''}>
      <p className="text-xs text-muted">Your balance right now</p>
      <p className={`tabular text-3xl font-extrabold ${mine > 0 ? 'text-pos' : mine < 0 ? 'text-neg' : ''}`}>
        {mine === 0 ? 'All square' : `${mine > 0 ? 'You get back ' : 'You owe '}${fmt(Math.abs(mine), trip.currency)}`}</p>
    </Card>
    <Card className="!p-0">
      <ul className="divide-y divide-line">{sorted.map(m => {
        const n = net[m.id] ?? 0
        return <li key={m.id} className="flex items-center gap-3 p-3">
          <Avatar name={m.display_name} dim={!!m.left_on} />
          <span className="flex-1 min-w-0"><span className="block font-medium truncate">{m.id === meId ? 'You' : m.display_name}</span>
            <span className="block text-xs text-muted">paid {fmt(paid(m.id), trip.currency)}{m.left_on && ` · left ${m.left_on}`}</span></span>
          <span className={`tabular font-bold ${n > 0 ? 'text-pos' : n < 0 ? 'text-neg' : 'text-muted'}`}>
            {n > 0 ? '+' : n < 0 ? '−' : ''}{fmt(Math.abs(n), trip.currency)}</span>
        </li>
      })}</ul>
    </Card>
    <Settlement {...p} />
  </div>
}
