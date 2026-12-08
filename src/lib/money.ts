// All money is integer minor units (paise). Pure + deterministic: no LLM, no floats.

export type Split = { memberId: string; share: number }
export type Expense = { id: string; amount: number; paidBy: string; day: string; splits: Split[] }
export type MemberSpan = { id: string; joinedDay: string; leftDay?: string | null }
export type Transfer = { from: string; to: string; amount: number }

/** Equal split; leftover paise go one each to the first members, so shares always sum to amount. */
export function splitEqual(amount: number, memberIds: string[]): Split[] {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('amount must be a non-negative integer')
  if (memberIds.length === 0) throw new Error('pick at least one person')
  const base = Math.floor(amount / memberIds.length)
  const rem = amount - base * memberIds.length
  return memberIds.map((memberId, i) => ({ memberId, share: base + (i < rem ? 1 : 0) }))
}

export function exactSplitError(amount: number, splits: Split[]): string | null {
  if (splits.length === 0) return 'pick at least one person'
  if (splits.some(s => !Number.isInteger(s.share) || s.share < 0)) return 'shares must be positive amounts'
  const sum = splits.reduce((a, s) => a + s.share, 0)
  return sum === amount ? null : `shares add up to ${sum}, need ${amount}`
}

/** Active on day D (YYYY-MM-DD) if joined on/before D and not left on/before D. */
export const activeOn = (m: MemberSpan, day: string) => m.joinedDay <= day && (!m.leftDay || day < m.leftDay)

/** Net per member: paid − consumed. Positive = is owed money. */
export function balances(memberIds: string[], expenses: Expense[]): Record<string, number> {
  const net: Record<string, number> = Object.fromEntries(memberIds.map(id => [id, 0]))
  for (const e of expenses) {
    net[e.paidBy] = (net[e.paidBy] ?? 0) + e.amount
    for (const s of e.splits) net[s.memberId] = (net[s.memberId] ?? 0) - s.share
  }
  return net
}

/** Debt simplification: match biggest debtor with biggest creditor until all settle. */
// shortcut: greedy gives ≤ n−1 transfers, not proven minimal (exact min is NP-hard); fine for trip-sized groups.
export function settle(net: Record<string, number>): Transfer[] {
  const debtors = Object.entries(net).filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }))
  const creditors = Object.entries(net).filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }))
  const byBig = (a: { id: string; v: number }, b: { id: string; v: number }) => b.v - a.v || a.id.localeCompare(b.id)
  const out: Transfer[] = []
  while (debtors.length && creditors.length) {
    debtors.sort(byBig); creditors.sort(byBig)
    const d = debtors[0], c = creditors[0], amt = Math.min(d.v, c.v)
    out.push({ from: d.id, to: c.id, amount: amt })
    d.v -= amt; c.v -= amt
    if (!d.v) debtors.shift()
    if (!c.v) creditors.shift()
  }
  return out
}

/** "₹1,234.50" from paise. */
export const fmt = (minor: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100)

/** "1,234.5" user input → 123450 paise. Returns NaN on bad input. */
export const toMinor = (s: string) => {
  const t = s.replace(/[,\s₹]/g, '')
  return /^\d+(\.\d{0,2})?$/.test(t) ? Math.round(Number(t) * 100) : NaN
}
