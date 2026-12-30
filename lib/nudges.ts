// Works out who should hear from us, when, and what must be respected first.
import { DAY, HOUR, type Industry, type Nudge } from './types.ts'
import { journeyOf, since, type Book, type Person } from './people.ts'

export type Due = Nudge & { id: string; due: number; person: Person; text: string; stop: string | null; late: number }
export const fill = (say: string, p: Person, i: Industry) => say.replace(/\{name\}/g, p.name.split(' ')[0]).replace(/\{owner\}/g, p.owner).replace(/\{place\}/g, p.place).replace(/\{us\}/g, i.app)
const hourInIndia = (t: number) => new Date(t + 5.5 * HOUR).getUTCHours()

/** Every reminder that belongs to where this person is now, due or not yet due. */
export function nudgesFor(i: Industry, b: Book, p: Person, now = Date.now()): Due[] {
  const j = journeyOf(i, p); if (p.status === 'lost' || p.status === 'left') return []
  const won = p.status === 'won', from = won && p.again.length ? p.again[p.again.length - 1] : since(p), list = won ? j.keep.nudges : j.stages[p.stage].nudges, place = won ? 'keep' : j.stages[p.stage].key
  return list.flatMap(n => {
    const id = `${j.key}.${place}.${n.key}`; if (b.off.includes(id)) return []
    const due = from + (b.wait[id] ?? n.after) * HOUR, run = won && p.again.length ? id + '#' + p.again.length : id
    return [{ ...n, id: run, due, person: p, text: fill(b.words[id] ?? n.say, p, i), late: Math.max(0, (now - due) / HOUR), stop: stopped(n, p, now) }]
  })
}
/** Why a customer message may not go out right now. */
export function stopped(n: Nudge, p: Person, now = Date.now()): string | null {
  if (n.who === 'team') return null
  if (!p.ok.messages) return 'They asked us not to message them'
  if (n.offer && !p.ok.offers) return 'They have not agreed to offers'
  const h = hourInIndia(now); return n.offer && (h < 10 || h >= 21) ? 'Held until 10 am, because it is an offer' : null
}
/** What is due now and not dealt with. Sample people quietly drop old after-sale reminders. */
export function dueNow(i: Industry, b: Book, now = Date.now()): Due[] {
  return b.people.flatMap(p => nudgesFor(i, b, p, now)).filter(n => n.due <= now && !n.person.done[n.id]).sort((a, c) => rank(c) - rank(a))
}
/** Bigger and fresher first: a lead loses value by the hour, so very old reminders sink. */
const rank = (n: Due) => Math.log10(n.person.value + 10) * (n.person.status === 'open' ? 1.3 : 1) / (1 + n.late / 72)
export const risk = (i: Industry, p: Person) => { const j = journeyOf(i, p); return p.signals.reduce((a, k) => a + (j.keep.signals.find(s => s.key === k)?.w ?? 0), 0) }
export const stuck = (i: Industry, p: Person, now = Date.now()) => p.status === 'open' && now - since(p) > journeyOf(i, p).stages[p.stage].sla * HOUR
export const daysAgo = (t: number, now = Date.now()) => Math.floor((now - t) / DAY)
