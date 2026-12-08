import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button, Card, Empty } from './ui'
import Settlement from './Settlement'
import { dayNo } from './ExpensesTab'
import { fmt } from '../lib/money'
import { CATEGORIES } from '../lib/types'
import type { TabProps } from '../lib/tabProps'

const COLORS = ['#ff6b35', '#16181d', '#0f9d58', '#3b82f6', '#a855f7', '#94a3b8']

export default function SummaryTab(p: TabProps) {
  const { trip, members, expenses } = p
  if (!expenses.length) return <Empty icon="📊" title="Nothing to analyse yet" text="Add some expenses and the report builds itself." />

  const cur = trip.currency, rupees = (m: number) => m / 100
  const total = expenses.reduce((a, e) => a + e.amount_minor, 0)
  const byCat = CATEGORIES.map(c => ({ name: `${c.icon} ${c.label}`, value: rupees(expenses.filter(e => e.category === c.id).reduce((a, e) => a + e.amount_minor, 0)) })).filter(x => x.value)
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

  return <div className="space-y-4">
    {trip.status === 'active' && <p className="text-xs rounded-xl bg-accent/10 text-ink p-3">Live preview. The admin can close the trip from People to lock the final report.</p>}
    <div className="grid grid-cols-2 gap-3">
      <Card><p className="text-xs text-muted">Total trip cost</p><p className="tabular text-2xl font-extrabold">{fmt(total, cur)}</p></Card>
      <Card><p className="text-xs text-muted">Per person (avg)</p><p className="tabular text-2xl font-extrabold">{fmt(Math.round(total / members.length), cur)}</p></Card>
    </div>

    <Card><h3 className="font-bold mb-2">Paid vs consumed</h3>
      <ul className="space-y-2 mb-3">{people.map(x => <li key={x.name} className="flex justify-between text-sm tabular">
        <span className="font-medium">{x.name}</span><span className="text-muted">paid {fmt(x.paid, cur)} · used {fmt(x.used, cur)}</span></li>)}</ul>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={people.map(x => ({ name: x.name, Paid: rupees(x.paid), Consumed: rupees(x.used) }))}>
          <CartesianGrid vertical={false} stroke="#e7e5e0" /><XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} /><Tooltip formatter={tip} /><Legend iconType="circle" />
          <Bar dataKey="Paid" fill="#16181d" radius={[6, 6, 0, 0]} /><Bar dataKey="Consumed" fill="#ff6b35" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>

    <div className="grid sm:grid-cols-2 gap-4">
      <Card><h3 className="font-bold">By category</h3>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart><Pie data={byCat} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
            {byCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={tip} /><Legend iconType="circle" /></PieChart>
        </ResponsiveContainer>
      </Card>
      <Card><h3 className="font-bold">Day by day</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={byDay}><CartesianGrid vertical={false} stroke="#e7e5e0" /><XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} /><Tooltip formatter={tip} /><Bar dataKey="value" name="Spent" fill="#ff6b35" radius={[6, 6, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </Card>
    </div>

    <Settlement {...p} />
    <Button variant="soft" className="w-full" onClick={csv}>Download CSV</Button>
  </div>
}
