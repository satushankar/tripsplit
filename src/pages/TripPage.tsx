import { lazy, Suspense } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Button, Skeleton } from '../components/ui'
import { useTrip } from '../lib/useTrip'
import RouteTab from '../components/RouteTab'
import ExpensesTab from '../components/ExpensesTab'
import BalancesTab from '../components/BalancesTab'
import PeopleTab from '../components/PeopleTab'
const SummaryTab = lazy(() => import('../components/SummaryTab'))

const TABS = [
  { to: 'route', label: 'Route', icon: '🗺️' }, { to: 'expenses', label: 'Expenses', icon: '🧾' },
  { to: 'balances', label: 'Balances', icon: '⚖️' }, { to: 'people', label: 'People', icon: '👥' },
  { to: 'summary', label: 'Summary', icon: '📊' },
]

export default function TripPage() {
  const { id = '' } = useParams()
  const t = useTrip(id)

  if (t.error) return <main className="mx-auto max-w-md p-8 text-center space-y-4">
    <div className="text-5xl">🔒</div><p className="font-semibold">{t.error}</p>
    <div className="flex gap-2 justify-center"><Button variant="soft" onClick={t.reload}>Retry</Button><Link to="/"><Button>Home</Button></Link></div>
  </main>
  if (!t.data || !t.money) return <main className="mx-auto max-w-2xl p-5 space-y-3"><Skeleton className="h-20" /><Skeleton className="h-40" /><Skeleton className="h-40" /></main>

  const { trip } = t.data
  const props = { ...t.data, ...t.money, reload: t.reload }
  return <div className="min-h-dvh pb-24 sm:pb-8">
    <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur border-b border-line">
      <div className="mx-auto max-w-2xl px-5 py-3 flex items-center gap-3">
        <Link to="/" className="size-9 grid place-items-center rounded-full hover:bg-ink/5" aria-label="All trips">←</Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-bold truncate">{trip.name}</h1>
          <p className="text-xs text-muted truncate">{trip.origin} → {trip.destination} · {trip.start_date} – {trip.end_date}</p>
        </div>
        {trip.status === 'closed' && <span className="text-xs font-semibold rounded-full px-2 py-1 bg-ink text-white">Closed</span>}
      </div>
      <nav className="hidden sm:flex mx-auto max-w-2xl px-5 gap-1 pb-2">
        {TABS.map(x => <NavLink key={x.to} to={`/t/${id}/${x.to}`} className={({ isActive }) => `px-3 py-1.5 rounded-full text-sm font-medium ${isActive ? 'bg-ink text-white' : 'hover:bg-ink/5'}`}>{x.label}</NavLink>)}
      </nav>
    </header>

    <main className="mx-auto max-w-2xl px-5 py-5">
      <Routes>
        <Route index element={<Navigate to={trip.status === 'closed' ? 'summary' : 'route'} replace />} />
        <Route path="route" element={<RouteTab {...props} />} />
        <Route path="expenses" element={<ExpensesTab {...props} />} />
        <Route path="balances" element={<BalancesTab {...props} />} />
        <Route path="people" element={<PeopleTab {...props} />} />
        <Route path="summary" element={<Suspense fallback={<Skeleton className="h-64" />}><SummaryTab {...props} /></Suspense>} />
      </Routes>
    </main>

    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
      {TABS.map(x => <NavLink key={x.to} to={`/t/${id}/${x.to}`} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-ink' : 'text-muted'}`}>
        <span className="text-lg leading-none">{x.icon}</span>{x.label}</NavLink>)}
    </nav>
  </div>
}
