import { toast } from 'sonner'
import { Avatar, Button, Card } from './ui'
import { fmt } from '../lib/money'
import type { TabProps } from '../lib/tabProps'

/** Who pays whom. UPI deep link for the payer, WhatsApp share for the group. */
export default function Settlement({ trip, members, meId, transfers }: TabProps) {
  const m = (id: string) => members.find(x => x.id === id)!
  const nm = (id: string) => id === meId ? 'You' : m(id).display_name
  const text = `${trip.name} — settle up (TripSplit)\n` + (transfers.length
    ? transfers.map(t => `• ${m(t.from).display_name} pays ${m(t.to).display_name} ${fmt(t.amount, trip.currency)}`).join('\n')
    : 'Everyone is settled 🎉')

  return <Card className="space-y-3">
    <div className="flex items-center justify-between">
      <h3 className="font-bold">Settle up · {transfers.length} payment{transfers.length === 1 ? '' : 's'}</h3>
      <div className="flex gap-1">
        <Button variant="ghost" className="!h-8 !px-2 text-xs" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied'))}>Copy</Button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Button variant="ghost" className="!h-8 !px-2 text-xs">WhatsApp</Button></a>
      </div>
    </div>
    {!transfers.length ? <p className="text-sm text-muted">Nobody owes anything. 🎉</p>
      : <ul className="space-y-2">{transfers.map(t => {
        const to = m(t.to)
        const upi = trip.currency === 'INR' && t.from === meId && to.upi_id
          ? `upi://pay?pa=${encodeURIComponent(to.upi_id)}&pn=${encodeURIComponent(to.display_name)}&am=${(t.amount / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(trip.name)}` : null
        return <li key={t.from + t.to} className="flex items-center gap-2 rounded-xl bg-ink/[0.03] p-2.5">
          <Avatar name={m(t.from).display_name} />
          <span className="flex-1 text-sm"><b>{nm(t.from)}</b> pay{t.from === meId ? '' : 's'} <b>{nm(t.to)}</b></span>
          <span className="tabular font-bold">{fmt(t.amount, trip.currency)}</span>
          {upi && <a href={upi} className="rounded-full bg-accent text-accent-ink text-xs font-bold px-3 h-8 grid place-items-center">Pay UPI</a>}
        </li>
      })}</ul>}
    <p className="text-[11px] text-muted">Debts are simplified: circular debts cancel out, so the group makes the fewest payments.</p>
  </Card>
}
