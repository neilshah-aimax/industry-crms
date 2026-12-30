import assert from 'node:assert/strict'
import { test } from 'node:test'
import { INDUSTRIES } from '../lib/industries/index.ts'
import { DAY, HOUR, knownFrom, type Industry } from '../lib/types.ts'
import { sampleBook } from '../lib/sample.ts'
import { causes, channelRows, funnel, kept, tally } from '../lib/funnel.ts'
import { dueNow, nudgesFor, stopped } from '../lib/nudges.ts'
import { cleanPhone, readLead, testLead } from '../lib/inbound.ts'
import { addLead, boughtAgain, bringBack, endWith, moveOn } from '../lib/leads.ts'
const by = (k: string) => INDUSTRIES.find(i => i.key === k)!, uniq = (l: string[]) => new Set(l).size === l.length
const lead = (phone = '9876500001') => ({ name: 'Test Person', phone, email: '', note: '', ref: '' })
const noon = Date.parse('2026-12-30T12:00:00+05:30'), night = Date.parse('2026-12-30T23:00:00+05:30')

for (const i of INDUSTRIES) test(`${i.name}: the setup holds together`, () => {
  assert.ok(uniq(i.channels.map(c => c.key))); assert.ok(i.channels.some(c => c.group === 'Business')); assert.ok(i.sources.every(s => s.url.startsWith('https://')))
  for (const j of i.journeys) {
    assert.ok(uniq(j.stages.map(s => s.key))); assert.ok(i.channels.some(c => !c.only || c.only.includes(j.key)))
    for (const l of [...j.stages.map(s => s.losses), j.keep.losses]) { assert.ok(uniq(l.map(x => x.key))); for (const x of l) for (const [k, v] of Object.entries(x.when ?? {})) assert.ok(i.details.find(d => d.key === k)?.values.some(y => y.v === v), `${x.key} names ${k}=${v}`) }
    for (const s of j.stages) { assert.ok(s.nudges.length && uniq(s.nudges.map(n => n.key)), s.key + ' needs reminders'); for (const n of s.nudges) assert.ok(n.after <= Math.max(s.sla * 1.2, 30), `${j.key}.${s.key}.${n.key} fires long after the limit`) }
    assert.ok(j.keep.marks.every((m, n) => !n || m.days > j.keep.marks[n - 1].days))
    if (j.keep.mode === 'return') assert.ok(j.keep.marks.every((m, n) => !n || m.rate > j.keep.marks[n - 1].rate))
  }
  for (const d of i.details) for (const v of d.values) for (const k of Object.keys(v.at ?? {})) assert.ok(i.journeys.some(j => { const at = j.stages.findIndex(s => s.key === k); return at >= 0 && at >= knownFrom(j, d) && knownFrom(j, d) >= 0 }), `${d.key} affects ${k} before it is known`)
})
for (const i of INDUSTRIES) test(`${i.name}: the sums add up`, () => {
  const b = sampleBook(i)
  for (const j of i.journeys) {
    const l = b.people.filter(p => p.journey === j.key), rows = funnel(j, l); assert.equal(rows[0].reached, l.length)
    rows.forEach((r, n) => { assert.equal(r.reached, r.moved + r.lost + r.open); if (n) assert.equal(r.reached, rows[n - 1].moved); assert.ok(r.winnable <= r.lostValue && r.prize <= r.winnable); const lost = l.filter(p => p.status === 'lost' && p.went.length === n + 1); assert.equal(tally(j.stages[n].losses, lost).reduce((a, x) => a + x.n, 0), r.lost) })
    const k = kept(j, l), c = l.filter(p => p.went.length > j.stages.length).length; assert.ok(k.every((m, n) => m.kept <= m.n && m.n <= c && (!n || m.n <= k[n - 1].n)))
    assert.equal(channelRows(i, j, b.people, () => 90).reduce((a, r) => a + r.leads, 0), l.length)
  }
})
test('the same industry always gets the same people', () => { const t = Date.now(), a = sampleBook(by('bank'), t), b = sampleBook(by('bank'), t); assert.deepEqual(a, b) })

test('planted causes are found, and very little else', () => {
  const planted: [string, string, string, string][] = [['bank', 'savings', 'kyc', 'Video call'], ['bank', 'loan', 'new', 'Next day or later'], ['goods', 'online', 'ordered', 'Cash on delivery'], ['hospital', 'visit', 'booked', 'Over a week'], ['hospital', 'surgery', 'estimate', 'Paying themselves'], ['food', 'dine', 'booked', 'Over 25 minutes'], ['insurance', 'life', 'new', 'Next day or later'], ['wealth', 'sip', 'new', 'Next day or later']]
  for (const [ind, jk, sk, v] of planted) { const i = by(ind), j = i.journeys.find(j => j.key === jk)!, n = j.stages.findIndex(s => s.key === sk), l = sampleBook(i).people.filter(p => p.journey === jk && (p.went.length > n + 1 || (p.went.length === n + 1 && p.status === 'lost'))); assert.ok(causes(i, l, p => p.went.length === n + 1, j, n).some(c => c.value === v), `${ind} ${sk}: ${v}`) }
  // The place someone lives has no effect in the sample data, so finding one is a false alarm.
  let tries = 0, wrong = 0
  for (const i of INDUSTRIES) { const b = sampleBook(i); for (const j of i.journeys) j.stages.forEach((_, n) => { const l = b.people.filter(p => p.journey === j.key && (p.went.length > n + 1 || (p.went.length === n + 1 && p.status === 'lost'))); tries += i.places.list.length; wrong += causes(i, l, p => p.went.length === n + 1, j, n).filter(c => c.detail === i.places.label).length }) }
  assert.ok(wrong / tries < 0.03, `${wrong} false alarms in ${tries}`)
})
test('a detail learned later is never blamed for an earlier loss', () => { const i = by('food'), j = i.journeys[0], l = sampleBook(i).people.filter(p => p.journey === 'dine' && (p.went.length > 1 || p.status === 'lost')); assert.ok(!causes(i, l, p => p.went.length === 1, j, 0).some(c => c.detail === 'How long they waited')) })

test('reminders start on time, once, and stop when someone moves on', () => {
  const i = by('bank'), b = sampleBook(i, Date.now(), 0), { person: p } = addLead(i, b, { ...lead(), channel: 'web', journey: 'savings' })
  assert.equal(dueNow(i, b).length, 0); assert.deepEqual(dueNow(i, b, p.created + 1 * HOUR).map(n => n.key), ['call']); p.done[nudgesFor(i, b, p)[0].id] = 'done'; assert.equal(dueNow(i, b, p.created + 1 * HOUR).length, 0)
  moveOn(i, p, 0); assert.ok(nudgesFor(i, b, p).every(n => n.id.startsWith('savings.need.')))
  b.off = ['savings.need.papers']; assert.ok(!nudgesFor(i, b, p).some(n => n.key === 'papers')); b.wait['savings.need.push'] = 5; assert.equal(nudgesFor(i, b, p)[0].due, p.went[1] + 5 * HOUR)
})
test('permission and hours are respected', () => {
  const i = by('goods'), b = sampleBook(i, noon, 0), { person: p } = addLead(i, b, { ...lead(), channel: 'store', journey: 'online' }), [msg, offer] = [i.journeys[0].stages[0].nudges[0], i.journeys[0].stages[0].nudges[1]]
  assert.equal(stopped(msg, p, night), null); assert.match(stopped(offer, p, noon)!, /not agreed to offers/); p.ok.offers = true; assert.equal(stopped(offer, p, noon), null); assert.match(stopped(offer, p, night)!, /10 am/); p.ok = { messages: false, offers: true }; assert.match(stopped(msg, p, noon)!, /not to message/)
})
test('nobody skips a safeguard, and nobody is lost without a reason', () => {
  const i = by('hospital'), b = sampleBook(i, Date.now(), 0), { person: p } = addLead(i, b, { ...lead(), channel: 'doctor', journey: 'surgery' }); moveOn(i, p, 0)
  assert.throws(() => moveOn(i, p, 1), { code: 'checks' }); moveOn(i, p, 2); assert.equal(p.stage, 2); assert.throws(() => endWith(i, p, ''), { code: 'reason' }); endWith(i, p, 'denied'); assert.equal(p.status, 'lost'); assert.throws(() => moveOn(i, p, 0), { code: 'closed' })
  bringBack(i, p); assert.equal(p.status, 'open'); assert.equal(p.reason, undefined); moveOn(i, p, 0); moveOn(i, p, 0); moveOn(i, p, 0); assert.equal(p.status, 'won'); boughtAgain(i, p); endWith(i, p, 'recovered'); assert.equal(p.status, 'left'); bringBack(i, p); assert.equal(p.status, 'won')
})
test('the same phone is never added twice', () => { const i = by('food'), b = sampleBook(i, Date.now(), 0); addLead(i, b, { ...lead(), channel: 'phone' }); const r = addLead(i, b, { ...lead('+91 98765-00001'), channel: 'maps' }); assert.equal(r.isNew, false); assert.equal(b.people.length, 1); assert.match(r.person.log.at(-1)!.text, /again through Google Maps/); assert.throws(() => addLead(i, b, { ...lead('123'), channel: 'maps' }), { code: 'phone' }) })
test('a lead goes only into a journey its channel serves', () => { const i = by('bank'), b = sampleBook(i, Date.now(), 0); assert.equal(addLead(i, b, { ...lead(), channel: 'marketplace', journey: 'savings' }).person.journey, 'loan') })
test('every connected app’s format is understood', () => {
  for (const i of INDUSTRIES) for (const c of i.channels.filter(c => c.shape)) { const l = readLead(c.shape!, testLead(c, 7)); assert.equal(l.phone, '+91 00000 20007', c.name); if (c.shape !== 'call') assert.match(l.name, /^Jaya Sample$/) }
  assert.throws(() => readLead('meta', { entry: [{ changes: [{ value: { leadgen_id: '1' } }] }] }), /field_data/); assert.throws(() => readLead('google', {})); assert.throws(() => readLead('form', null)); assert.match(readLead('form', { Name: 'A', Mobile: '9876543210', city: 'Pune' }).note, /city: Pune/)
})
test('phone numbers', () => { for (const x of ['9876543210', '09876543210', '919876543210', '+91 98765 43210', '0091-98765-43210']) assert.equal(cleanPhone(x), '+91 98765 43210'); assert.equal(cleanPhone('+44 7700 900123'), '+447700900123'); assert.equal(cleanPhone('12345'), '') })
test('hospital messages never hint at the illness', () => { for (const j of by('hospital').journeys) for (const n of [...j.stages.flatMap(s => s.nudges), ...j.keep.nudges].filter(n => n.who === 'customer')) assert.ok(!/surgery|operation|cancer|department|test result|wound|pregnan/i.test(n.say), n.say) })
test('referring doctors have no cost', () => assert.equal(by('hospital').channels.find(c => c.key === 'doctor')!.cost, 0))
