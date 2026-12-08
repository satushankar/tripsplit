import { describe, expect, it } from 'vitest'
import { activeOn, balances, exactSplitError, settle, splitEqual, toMinor, type Expense } from './money'

const sum = (xs: { share: number }[]) => xs.reduce((a, x) => a + x.share, 0)

describe('splitEqual', () => {
  it('rounds so shares sum exactly', () => {
    const s = splitEqual(10000, ['a', 'b', 'c'])
    expect(s.map(x => x.share)).toEqual([3334, 3333, 3333])
    expect(sum(s)).toBe(10000)
  })
  it('handles amount smaller than people', () => expect(sum(splitEqual(2, ['a', 'b', 'c']))).toBe(2))
  it('rejects empty split', () => expect(() => splitEqual(100, [])).toThrow())
})

describe('exact split', () => {
  it('accepts exact total', () => expect(exactSplitError(500, [{ memberId: 'a', share: 200 }, { memberId: 'b', share: 300 }])).toBeNull())
  it('rejects wrong total', () => expect(exactSplitError(500, [{ memberId: 'a', share: 200 }])).toMatch(/200/))
})

describe('activeOn (late joiner / early leaver)', () => {
  const neha = { id: 'n', joinedDay: '2026-12-04' }
  const left = { id: 'l', joinedDay: '2026-12-01', leftDay: '2026-12-03' }
  it('late joiner not active before join day', () => expect(activeOn(neha, '2026-12-02')).toBe(false))
  it('late joiner active on join day', () => expect(activeOn(neha, '2026-12-04')).toBe(true))
  it('leaver not active from leave day', () => expect(activeOn(left, '2026-12-03')).toBe(false))
  it('leaver active before leave day', () => expect(activeOn(left, '2026-12-02')).toBe(true))
})

describe('balances + settle', () => {
  it('payer in own split is not owed their own share', () => {
    const e: Expense = { id: '1', amount: 300, paidBy: 'a', day: 'd', splits: splitEqual(300, ['a', 'b', 'c']) }
    expect(balances(['a', 'b', 'c'], [e])).toEqual({ a: 200, b: -100, c: -100 })
  })
  it('circular debt A→B→C→A collapses to nothing', () => {
    const ex: Expense[] = [
      { id: '1', amount: 100, paidBy: 'b', day: 'd', splits: [{ memberId: 'a', share: 100 }] },
      { id: '2', amount: 100, paidBy: 'c', day: 'd', splits: [{ memberId: 'b', share: 100 }] },
      { id: '3', amount: 100, paidBy: 'a', day: 'd', splits: [{ memberId: 'c', share: 100 }] },
    ]
    expect(settle(balances(['a', 'b', 'c'], ex))).toEqual([])
  })
  it('split among some people only affects them', () => {
    const e: Expense = { id: '1', amount: 200, paidBy: 'a', day: 'd', splits: splitEqual(200, ['a', 'b']) }
    expect(balances(['a', 'b', 'c'], [e]).c).toBe(0)
  })
  it('PDF sample scenario (Rajasthan trip)', () => {
    const [A, R, K, N] = ['aman', 'riya', 'karan', 'neha']
    const ex: Expense[] = [
      { id: 'hotel', amount: 900000, paidBy: A, day: '2026-12-01', splits: splitEqual(900000, [A, R, K]) },
      { id: 'dinner', amount: 240000, paidBy: R, day: '2026-12-02', splits: splitEqual(240000, [A, R, K]) },
      { id: 'scooter', amount: 120000, paidBy: K, day: '2026-12-04', splits: splitEqual(120000, [A, R, K, N]) },
    ]
    const net = balances([A, R, K, N], ex)
    expect(Object.values(net).reduce((a, b) => a + b, 0)).toBe(0)
    expect(settle(net)).toEqual([
      { from: K, to: A, amount: 290000 },
      { from: R, to: A, amount: 170000 },
      { from: N, to: A, amount: 30000 },
    ])
  })
})

describe('toMinor', () => {
  it('parses rupees', () => expect(toMinor('1,234.5')).toBe(123450))
  it('rejects junk', () => expect(toMinor('12.345')).toBeNaN())
})
