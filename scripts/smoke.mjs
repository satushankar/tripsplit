// End-to-end check of DB rules against the live Supabase project: node --env-file=.env.local scripts/smoke.mjs
import { createClient } from '@supabase/supabase-js'
const mk = () => createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
const ok = (c, msg) => { console.log(c ? '✅' : '❌', msg); if (!c) process.exitCode = 1 }

const A = mk(), B = mk(), X = mk()
for (const c of [A, B, X]) { const { error } = await c.auth.signInAnonymously(); if (error) throw error }

const { data: trip, error: e1 } = await A.rpc('create_demo_trip', { p_display_name: 'Aman' })
ok(!e1 && trip, 'admin creates demo trip ' + (e1?.message ?? ''))
const { data: t } = await A.from('trips').select('*').eq('id', trip).single()
const { data: members } = await A.from('members').select('*').eq('trip_id', trip)
const id = n => members.find(m => m.display_name === n).id
const { data: stops } = await A.from('stops').select('name').eq('trip_id', trip).order('position')
ok(stops.map(s => s.name).join('>') === 'Delhi>Jaipur>Ajmer>Pushkar>Udaipur', 'route order with Ajmer inserted: ' + stops.map(s => s.name).join(' > '))

const { data: hidden } = await X.from('trips').select('id').eq('id', trip)
ok(hidden.length === 0, 'outsider cannot read trip')

const { data: jt, error: je } = await B.rpc('join_trip', { p_code: t.join_code.toLowerCase(), p_display_name: 'Bob' })
ok(jt === trip && !je, 'member joins via code')
const { data: bMembers } = await B.from('members').select('id, user_id').eq('trip_id', trip)
const bob = bMembers.find(m => m.user_id).id && (await B.auth.getUser()).data.user.id
const bobId = bMembers.find(m => m.user_id === bob).id

const base = { trip_id: trip, title: 'Test', category: 'food', paid_by: bobId, split_type: 'equal', id: '' }
let r = await B.rpc('save_expense', { p: { ...base, amount_minor: 100, spent_on: t.start_date, splits: [{ member_id: bobId, share_minor: 60 }, { member_id: id('Riya'), share_minor: 30 }] } })
ok(r.error?.message.includes('add up'), 'rejects shares that do not sum: ' + r.error?.message)

r = await B.rpc('save_expense', { p: { ...base, amount_minor: 100, spent_on: t.start_date, splits: [{ member_id: id('Neha'), share_minor: 100 }] } })
ok(r.error?.message.includes('admin'), 'member cannot charge late joiner for earlier day: ' + r.error?.message)

r = await A.rpc('save_expense', { p: { ...base, paid_by: id('Aman'), amount_minor: 100, spent_on: t.start_date, splits: [{ member_id: id('Neha'), share_minor: 100 }] } })
ok(!r.error, 'admin CAN include late joiner explicitly')
const eid = r.data

const { data: ex } = await A.from('expenses').select('version').eq('id', eid).single()
const upd = v => ({ ...base, id: eid, version: v, paid_by: id('Aman'), amount_minor: 200, spent_on: t.start_date, splits: [{ member_id: id('Neha'), share_minor: 200 }] })
const [u1, u2] = [await A.rpc('save_expense', { p: upd(ex.version) }), await A.rpc('save_expense', { p: upd(ex.version) })]
ok(!u1.error && u2.error?.code === '40001', 'second edit on stale version is rejected (no lost update)')

r = await B.from('trips').update({ status: 'closed' }).eq('id', trip).select()
ok(r.data?.length === 0, 'member cannot close trip')
r = await A.from('trips').update({ status: 'closed', version: t.version + 1 }).eq('id', trip).eq('version', t.version).select()
ok(r.data?.length === 1, 'admin closes trip')
r = await B.from('stops').insert({ trip_id: trip, name: 'Late', position: 9 })
ok(!!r.error, 'closed trip is read-only')
