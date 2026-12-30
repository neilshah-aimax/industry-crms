// The sums behind the funnel, the causes and the after-sale pages. No screens and no storage, so they are easy to test.
import { DAY, knownFrom, type Channel, type Industry, type Journey, type Loss } from './types.ts'
import type { Person } from './people.ts'

export type Row = { key: string; name: string; reached: number; moved: number; lost: number; open: number; late: number; rate: number | null; days: number | null; lostValue: number; winnable: number; prize: number }
const middle = (l: number[]) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** One row per stage. `prize` is what fixing a stage is worth: the value of people we could have kept, times their chance of finishing
 * the later stages. Without that chance the first stage always looks worst, simply because everyone passes through it. The rate counts only people whose outcome at that stage is known, so open leads do not look like failures. */
export function funnel(j: Journey, people: Person[], now = Date.now()): Row[] {
  const rows = j.stages.map((st, i) => {
    const here = people.filter(p => p.went.length > i), moved = here.filter(p => p.went.length > i + 1), rest = here.filter(p => p.went.length === i + 1), lost = rest.filter(p => p.status === 'lost'), open = rest.filter(p => p.status === 'open')
    const fair = new Set(st.losses.filter(l => l.fair).map(l => l.key))
    return { key: st.key, name: st.name, reached: here.length, moved: moved.length, lost: lost.length, open: open.length, late: open.filter(p => now - p.went[i] > st.sla * 36e5).length, rate: moved.length + lost.length ? moved.length / (moved.length + lost.length) : null, days: middle(moved.map(p => (p.went[i + 1] - p.went[i]) / DAY)), lostValue: lost.reduce((a, p) => a + p.value, 0), winnable: lost.filter(p => !fair.has(p.reason!)).reduce((a, p) => a + p.value, 0), prize: 0 }
  })
  rows.forEach((r, i) => { r.prize = r.winnable * rows.slice(i + 1).reduce((a, x) => a * (x.rate ?? 1), 1) }); return rows
}
export const firstToFix = (rows: Row[]) => [...rows].sort((a, b) => b.prize - a.prize)[0]
export const tally = (losses: Loss[], people: Person[]) => {
  const n = people.length, out = losses.map(l => ({ ...l, n: people.filter(p => p.reason === l.key).length })), none = n - out.reduce((a, l) => a + l.n, 0)
  return [...out, ...(none > 0 ? [{ key: 'none', name: 'No reason recorded', fix: 'Ask the team to pick a reason every time. Without it, nobody can fix the cause.', w: 0, n: none } as Loss & { n: number }] : [])].filter(l => l.n).sort((a, b) => b.n - a.n)
}

export type Cause = { detail: string; value: string; n: number; rate: number; rest: number; extra: number }
/** Which details go together with losing people. Shows only gaps unlikely to be luck: at least 25 people on each side and a 99% test,
 * because many details are compared at once. `at` is the stage, so a detail learned later is never blamed for an earlier loss. */
export function causes(i: Industry, people: Person[], isLost: (p: Person) => boolean, j: Journey, at: number): Cause[] {
  const sides: { name: string; of: (p: Person) => string }[] = [{ name: 'Channel', of: p => i.channels.find(c => c.key === p.channel)?.name ?? '' }, { name: i.places.label, of: p => p.place }, ...i.details.filter(x => { const k = knownFrom(j, x); return k >= 0 && k <= at }).map(x => ({ name: x.name, of: (p: Person) => p.details[x.key] ?? '' }))]
  const total = people.length, bad = people.filter(isLost).length, out: Cause[] = []
  for (const s of sides) {
    const g = new Map<string, [number, number]>(); for (const p of people) { const v = s.of(p); if (!v) continue; const c = g.get(v) ?? [0, 0]; c[0]++; if (isLost(p)) c[1]++; g.set(v, c) }
    for (const [value, [n, l]] of g) {
      const m = total - n; if (n < 25 || m < 25) continue
      const a = l / n, b = (bad - l) / m, all = bad / total, z = (a - b) / Math.sqrt(all * (1 - all) * (1 / n + 1 / m) || 1)
      if (z > 2.58) out.push({ detail: s.name, value, n, rate: a, rest: b, extra: Math.round(n * (a - b)) })
    }
  }
  return out.sort((a, b) => b.extra - a.extra)
}

export const wonAt = (j: Journey, p: Person) => p.went[j.stages.length]
export type Kept = { key: string; name: string; days: number; n: number; kept: number; rate: number | null }
/** Share still with us (or back again) at each mark, counting only people who became customers long enough ago to know. */
export function kept(j: Journey, people: Person[], now = Date.now()): Kept[] {
  const c = people.filter(p => p.went.length > j.stages.length)
  return j.keep.marks.map(m => {
    const old = c.filter(p => wonAt(j, p) + m.days * DAY <= now), yes = old.filter(p => keptAt(j, p, m.days))
    return { key: m.key, name: m.name, days: m.days, n: old.length, kept: yes.length, rate: old.length ? yes.length / old.length : null }
  })
}
export const keptAt = (j: Journey, p: Person, days: number) => { const line = wonAt(j, p) + days * DAY; return j.keep.mode === 'stay' ? !(p.status === 'left' && p.ended! <= line) : p.again.some(t => t <= line) }

export type ChannelRow = { channel: Channel; leads: number; won: number; rate: number | null; spend: number; perCustomer: number | null; keptN: number; keptRate: number | null; perKept: number | null }
/** The cheapest lead is often not the cheapest customer, so each channel is followed all the way to who stayed. */
export function channelRows(i: Industry, j: Journey | null, people: Person[], markOf: (j: Journey) => number, now = Date.now()): ChannelRow[] {
  return i.channels.filter(c => !j || !c.only || c.only.includes(j.key)).map(channel => {
    const l = people.filter(p => p.channel === channel.key && (!j || p.journey === j.key)), jo = (p: Person) => i.journeys.find(x => x.key === p.journey)!
    const won = l.filter(p => p.went.length > jo(p).stages.length), decided = l.filter(p => p.status !== 'open').length, spend = l.length * channel.cost
    const old = won.filter(p => wonAt(jo(p), p) + markOf(jo(p)) * DAY <= now), k = old.filter(p => keptAt(jo(p), p, markOf(jo(p)))).length, keptRate = old.length >= 12 ? k / old.length : null
    const perCustomer = won.length >= 12 ? spend / won.length : null
    return { channel, leads: l.length, won: won.length, rate: decided >= 10 ? won.length / decided : null, spend, perCustomer, keptN: old.length, keptRate, perKept: perCustomer !== null && keptRate ? perCustomer / keptRate : null }
  }).sort((a, b) => b.leads - a.leads)
}
