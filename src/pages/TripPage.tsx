import { lazy, Suspense } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { ArrowLeft, ChartColumn, Lock, ReceiptText, Route as RouteIcon, Scale, Users } from 'lucide-react'
import { Button, Skeleton, cx } from '../components/ui'
import { useTrip } from '../lib/useTrip'
import RouteTab from '../components/RouteTab'
import ExpensesTab from '../components/ExpensesTab'
import BalancesTab from '../components/BalancesTab'
import PeopleTab from '../components/PeopleTab'
const SummaryTab = lazy(() => import('../components/SummaryTab'))

const TABS = [
  { to: 'route', label: 'Route', icon: RouteIcon }, { to: 'expenses', label: 'Expenses', icon: ReceiptText },
  { to: 'balances', label: 'Balances', icon: Scale }, { to: 'people', label: 'People', icon: Users },
  { to: 'summary', label: 'Summary', icon: ChartColumn },
]

export default function TripPage() {
  const { id = '' } = useParams()
  const t = useTrip(id)

  if (t.error) return <main className="mx-auto max-w-md p-8 text-center space-y-4">
    <Lock className="mx-auto" size={40} strokeWidth={1.5} /><p className="font-medium">{t.error}</p>
    <div className="flex gap-2 justify-center"><Button variant="soft" onClick={t.reload}>Retry</Button><Link to="/"><Button>Home</Button></Link></div>
  </main>
  if (!t.data || !t.money) return <main className="mx-auto max-w-2xl p-5 space-y-3"><Skeleton className="h-20" /><Skeleton className="h-40" /><Skeleton className="h-40" /></main>

  const { trip } = t.data
  const props = { ...t.data, ...t.money, reload: t.reload }
  return <div className="min-h-dvh pb-28 sm:pb-10">
    <header className="sticky top-0 z-30 bg-bg/90 backdrop-blur">
      <div className="mx-auto max-w-2xl px-4 pt-4 pb-2 grid grid-cols-[40px_1fr_40px] items-center">
        <Link to="/" className="grid place-items-center size-10 rounded-full bg-card shadow-soft" aria-label="All trips"><ArrowLeft size={20} strokeWidth={1.75} /></Link>
        <div className="text-center min-w-0">
          <h1 className="text-lg font-medium truncate">{trip.name}</h1>
          <p className="text-xs text-muted truncate">{trip.origin} → {trip.destination}{trip.status === 'closed' && ' · Closed'}</p>
        </div>
      </div>
      <nav className="hidden sm:flex mx-auto max-w-2xl px-4 gap-1 pb-3 justify-center">
        {TABS.map(x => <NavLink key={x.to} to={`/t/${id}/${x.to}`} className={({ isActive }) => cx('px-4 h-9 grid place-items-center rounded-full text-sm', isActive ? 'bg-accent font-medium' : 'hover:bg-card')}>{x.label}</NavLink>)}
      </nav>
    </header>

    <main className="mx-auto max-w-2xl px-4 py-3">
      <Routes>
        <Route index element={<Navigate to={trip.status === 'closed' ? 'summary' : 'route'} replace />} />
        <Route path="route" element={<RouteTab {...props} />} />
        <Route path="expenses" element={<ExpensesTab {...props} />} />
        <Route path="balances" element={<BalancesTab {...props} />} />
        <Route path="people" element={<PeopleTab {...props} />} />
        <Route path="summary" element={<Suspense fallback={<Skeleton className="h-64" />}><SummaryTab {...props} /></Suspense>} />
      </Routes>
    </main>

    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-card rounded-t-[28px] shadow-[0_-4px_24px_rgb(0_0_0/.05)] grid grid-cols-5 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {TABS.map(x => <NavLink key={x.to} to={`/t/${id}/${x.to}`} aria-label={x.label} className="grid place-items-center h-12">
        {({ isActive }) => <span className={cx('grid place-items-center size-11 rounded-full transition', isActive ? 'bg-accent' : 'text-muted')}><x.icon size={22} strokeWidth={1.75} /></span>}
      </NavLink>)}
    </nav>
  </div>
}
