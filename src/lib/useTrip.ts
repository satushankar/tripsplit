import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import type { Activity, ExpenseRow, Member, Stop, Trip } from './types'
import { balances, settle, type Expense } from './money'

export type TripData = { trip: Trip; members: Member[]; stops: Stop[]; expenses: ExpenseRow[]; activity: Activity[]; meId: string }

/** Loads one trip and live-refreshes on any change by anyone (Supabase Realtime). */
export function useTrip(tripId: string) {
  const [data, setData] = useState<TripData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [{ data: u }, t, m, s, e, a] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('trips').select('*').eq('id', tripId).maybeSingle(),
      supabase.from('members').select('*').eq('trip_id', tripId).order('joined_at'),
      supabase.from('stops').select('*').eq('trip_id', tripId).order('position'),
      supabase.from('expenses').select('*, expense_splits(member_id, share_minor)').eq('trip_id', tripId).order('spent_on', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('activity').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }).limit(50),
    ])
    const err = t.error ?? m.error ?? s.error ?? e.error ?? a.error
    if (err) return setError(err.message)
    if (!t.data) return setError('Trip not found, or you are not a member yet.')
    const members = m.data as Member[]
    setData({
      trip: t.data as Trip, members, stops: s.data as Stop[], expenses: e.data as ExpenseRow[], activity: a.data as Activity[],
      meId: members.find(x => x.user_id === u.user?.id)?.id ?? '',
    })
    setError(null)
  }, [tripId])

  useEffect(() => {
    load()
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => { clearTimeout(timer); timer = setTimeout(load, 150) }
    const ch = supabase.channel(`trip-${tripId}`)
    for (const table of ['trips', 'members', 'stops', 'expenses', 'activity'])
      ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `${table === 'trips' ? 'id' : 'trip_id'}=eq.${tripId}` }, refresh)
    ch.subscribe()
    return () => { clearTimeout(timer); supabase.removeChannel(ch) }
  }, [tripId, load])

  const money = useMemo(() => {
    if (!data) return null
    const ex: Expense[] = data.expenses.map(e => ({
      id: e.id, amount: e.amount_minor, paidBy: e.paid_by, day: e.spent_on,
      splits: e.expense_splits.map(s => ({ memberId: s.member_id, share: s.share_minor })),
    }))
    const net = balances(data.members.map(m => m.id), ex)
    return { net, transfers: settle(net) }
  }, [data])

  return { data, money, error, reload: load }
}

export const log = (tripId: string, actor: string, text: string) =>
  supabase.from('activity').insert({ trip_id: tripId, actor, text }).then(() => {})
