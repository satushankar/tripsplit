import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { ChartColumn, Download } from 'lucide-react'
import { Button, Card, Empty, IconCircle, SectionTitle } from './ui'
import Settlement from './Settlement'
import { dayNo } from './ExpensesTab'
import { fmt } from '../lib/money'
import { CATEGORIES } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

// DESIGN.md pastels (recharts needs hex, not classes)
const HEX: Record<string, string> = { 'bg-purple': '#9D7BEF', 'bg-orange': '#F28C4E', 'bg-teal': '#5ECFCB', 'bg-yellow': '#F7D54A', 'bg-pink': '#F58BB0', 'bg-grey': '#B8BCC8' }
const short = (v: unknown) => { const n = Number(v); return n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n) }

export default function SummaryTab(p: TabProps) {
  const { trip, members, expenses } = p
  if (!expenses.length) return <Empty icon={ChartColumn} title="Nothing to analyse yet" text="Add some expenses and the report builds itself." />

  const cur = trip.currency, rupees = (m: number) => m / 100
  const total = expenses.reduce((a, e) => a + e.amount_minor, 0)
  const byCat = CATEGORIES.map(c => ({ name: c.label, c, value: rupees(expenses.filter(e => e.category === c.id).reduce((a, e) => a + e.amount_minor, 0)) })).filter(x => x.value)
  const days = [...new Set(expenses.map(e => e.spent_on))].sort()
  const byDay = days.map(d => ({ name: `Day ${dayNo(trip.start_date, d)}`, value: rupees(expenses.filter(e => e.spent_on === d).reduce((a, e) => a + e.amount_minor, 0)) }))
  const people = members.map(m => ({
    name: m.display_name,
    paid: expenses.filter(e => e.paid_by === m.id).reduce((a, e) => a + e.amount_minor, 0),
    used: expenses.flatMap(e => e.expense_splits).filter(s => s.member_id === m.id).reduce((a, s) => a + s.share_minor, 0),
  }))
  const tip = (v: unknown) => fmt(Math.round(Number(v) * 100), cur)

  function csv() {
    const name = (id: string) => members.find(m => m.id === id)?.display_name ?? ''
    const rows = [['Date', 'Title', 'Category', 'Amount', 'Paid by', ...members.map(m => m.display_name)],
      ...expenses.map(e => [e.spent_on, e.title, e.category, (e.amount_minor / 100).toFixed(2), name(e.paid_by),
        ...members.map(m => ((e.expense_splits.find(s => s.member_id === m.id)?.share_minor ?? 0) / 100).toFixed(2))])]
    const blob = new Blob([rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${trip.name}.csv` }); a.click()
  }

  const axis = { tickLine: false, axisLine: false, fontSize: 12, tick: { fill: '#8B8D98' } }
  return <div className="space-y-4">
    {trip.status === 'active' && <p className="text-xs rounded-[18px] bg-accent-soft p-3">Live preview. The admin can close the trip from People to lock the final report.</p>}
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-[18px] bg-accent p-4"><p className="text-sm">Total cost</p><p className="tabular text-[22px] font-semibold">{fmt(total, cur)}</p></div>
      <div className="rounded-[18px] bg-accent p-4"><p className="text-sm">Per person</p><p className="tabular text-[22px] font-semibold">{fmt(Math.round(total / members.length), cur)}</p></div>
    </div>

    <Card>
      <SectionTitle>Day by day</SectionTitle>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={byDay} margin={{ top: 22, left: 0, right: 0 }}>
          <XAxis dataKey="name" {...axis} /><Tooltip formatter={tip} cursor={{ fill: '#F5F6FA', radius: 12 }} />
          <Bar dataKey="value" name="Spent" fill="#F7D54A" radius={12} maxBarSize={48}><LabelList dataKey="value" position="top" formatter={short} fontSize={11} fill="#8B8D98" /></Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>

    <Card>
      <SectionTitle>By category</SectionTitle>
      <div className="flex items-center gap-4">
        <div className="w-36 h-36 shrink-0"><ResponsiveContainer>
          <PieChart><Pie data={byCat} dataKey="value" nameKey="name" innerRadius={44} outerRadius={68} paddingAngle={3} cornerRadius={6} stroke="none">
            {byCat.map(x => <Cell key={x.name} fill={HEX[x.c.color]} />)}</Pie><Tooltip formatter={tip} /></PieChart>
        </ResponsiveContainer></div>
        <ul className="flex-1 space-y-2">{byCat.map(x => <li key={x.name} className="flex items-center gap-2 text-sm">
          <IconCircle icon={x.c.icon} color={x.c.color} size={28} /><span className="flex-1">{x.name}</span>
          <span className="tabular font-medium">{Math.round(x.value / rupees(total) * 100)}%</span></li>)}</ul>
      </div>
    </Card>

    <Card>
      <SectionTitle>Paid vs consumed</SectionTitle>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={people.map(x => ({ name: x.name, Paid: rupees(x.paid), Consumed: rupees(x.used) }))} margin={{ top: 22 }} barGap={4}>
          <XAxis dataKey="name" {...axis} /><Tooltip formatter={tip} cursor={{ fill: '#F5F6FA', radius: 12 }} />
          <Bar dataKey="Paid" fill="#1C1C22" radius={10} maxBarSize={22}><LabelList dataKey="Paid" position="top" formatter={short} fontSize={10} fill="#8B8D98" /></Bar>
          <Bar dataKey="Consumed" fill="#F7D54A" radius={10} maxBarSize={22}><LabelList dataKey="Consumed" position="top" formatter={short} fontSize={10} fill="#8B8D98" /></Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex gap-4 text-xs text-muted justify-center mb-3"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-ink" />Paid</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" />Consumed</span></div>
      <ul className="space-y-2">{people.map(x => <li key={x.name} className="flex justify-between rounded-[18px] bg-surface px-4 py-3 text-sm tabular">
        <span className="font-medium">{x.name}</span><span className="text-muted">paid {fmt(x.paid, cur)} · used {fmt(x.used, cur)}</span></li>)}</ul>
    </Card>

    <Settlement {...p} />
    <Button variant="soft" className="w-full !bg-card shadow-soft" onClick={csv}><Download size={16} strokeWidth={1.75} /> Download CSV</Button>
  </div>
}
