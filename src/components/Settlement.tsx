import { toast } from 'sonner'
import { ArrowRight, Copy, Share2 } from 'lucide-react'
import { Avatar, Card, SectionTitle } from './ui'
import { fmt } from '../lib/money'
import type { TabProps } from '../lib/tabProps'

/** Who pays whom. UPI deep link for the payer, WhatsApp share for the group. */
export default function Settlement({ trip, members, meId, transfers }: TabProps) {
  const m = (id: string) => members.find(x => x.id === id)!
  const nm = (id: string) => id === meId ? 'You' : m(id).display_name
  const text = `${trip.name} — settle up (TripSplit)\n` + (transfers.length
    ? transfers.map(t => `• ${m(t.from).display_name} pays ${m(t.to).display_name} ${fmt(t.amount, trip.currency)}`).join('\n')
    : 'Everyone is settled 🎉')

  return <Card>
    <SectionTitle action={<div className="flex gap-1">
      <button className="grid place-items-center size-10 rounded-full bg-surface" aria-label="Copy settlement" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied'))}><Copy size={18} strokeWidth={1.75} /></button>
      <a className="grid place-items-center size-10 rounded-full bg-surface" aria-label="Share on WhatsApp" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Share2 size={18} strokeWidth={1.75} /></a>
    </div>}>Settle up</SectionTitle>
    {!transfers.length ? <p className="text-sm text-muted">Nobody owes anything. All square.</p>
      : <ul className="space-y-2">{transfers.map(t => {
        const to = m(t.to)
        const upi = trip.currency === 'INR' && t.from === meId && to.upi_id
          ? `upi://pay?pa=${encodeURIComponent(to.upi_id)}&pn=${encodeURIComponent(to.display_name)}&am=${(t.amount / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(trip.name)}` : null
        return <li key={t.from + t.to} className="flex items-center gap-2 rounded-[18px] bg-surface p-3">
          <Avatar name={m(t.from).display_name} size={36} />
          <ArrowRight size={16} strokeWidth={1.75} className="text-muted shrink-0" />
          <Avatar name={to.display_name} size={36} />
          <span className="flex-1 min-w-0 text-sm truncate"><span className="font-medium">{nm(t.from)}</span> <span className="text-muted">pay{t.from === meId ? '' : 's'}</span> <span className="font-medium">{nm(t.to)}</span></span>
          <span className="tabular text-[15px] font-semibold">{fmt(t.amount, trip.currency)}</span>
          {upi && <a href={upi} className="rounded-full bg-accent text-xs font-medium px-3 h-8 grid place-items-center">Pay</a>}
        </li>
      })}</ul>}
    <p className="text-[11px] text-muted mt-3">{transfers.length} payment{transfers.length === 1 ? '' : 's'}. Circular debts cancel out, so the group makes the fewest payments.</p>
  </Card>
}
