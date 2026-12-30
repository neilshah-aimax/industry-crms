// Everything that changes a person. Used by the buttons, the lead connectors and the tests.
import { DAY, type Industry } from './types.ts'
import { channelOf, journeyOf, since, type Book, type Person } from './people.ts'
import { cleanPhone, type Lead } from './inbound.ts'
export class Oops extends Error { code: string; constructor(code: string) { super(code); this.code = code } }
const log = (p: Person, kind: Person['log'][number]['kind'], text: string, at = Date.now()) => { p.log.push({ at, kind, text }) }

export function addLead(i: Industry, b: Book, x: Lead & { channel: string; journey?: string; place?: string; owner?: string; company?: string; details?: Record<string, string>; ok?: { messages: boolean; offers: boolean }; value?: number }): { person: Person; isNew: boolean } {
  const ch = channelOf(i, x.channel), phone = cleanPhone(x.phone); if (!phone && !x.email) throw new Oops('phone')
  const known = b.people.find(p => (phone && p.phone === phone) || (x.email && p.email === x.email))
  if (known) { log(known, 'lead', `Came in again through ${ch.name}${x.note ? '. ' + x.note : ''}`); return { person: known, isNew: false } }
  if (b.people.length > 6000) throw new Oops('full')
  const j = i.journeys.find(j => j.key === x.journey && (!ch.only || ch.only.includes(j.key))) ?? i.journeys.find(j => !ch.only || ch.only.includes(j.key))!, now = Date.now(), no = b.next++
  const person: Person = { id: i.key.slice(0, 2) + no, no, name: x.name || 'Name not given', phone, email: x.email, company: x.company, journey: j.key, channel: ch.key, place: x.place && i.places.list.includes(x.place) ? x.place : '', owner: x.owner && i.owners.includes(x.owner) ? x.owner : i.owners[0], details: x.details ?? {}, value: x.value || Math.round((j.value[0] + j.value[1]) / 4), created: now, stage: 0, went: [now], status: 'open', again: [], signals: [], done: {}, ok: x.ok ?? { messages: true, offers: false }, log: [] }
  log(person, 'lead', `Came in through ${ch.name}${x.note ? '. ' + x.note : ''}`); b.people.push(person); return { person, isNew: true }
}
export function moveOn(i: Industry, p: Person, ticked: number) {
  const j = journeyOf(i, p); if (p.status !== 'open') throw new Oops('closed')
  if (ticked < (j.stages[p.stage].checks?.length ?? 0)) throw new Oops('checks')
  const now = Date.now()
  if (p.stage === 0) { const h = (now - p.created) / 36e5; if ('reply' in p.details || i.details.some(d => d.key === 'reply' && !d.from)) p.details.reply ??= h <= 1 ? 'Within 1 hour' : h <= 24 ? 'Same day' : 'Next day or later' }
  p.stage++; p.went.push(now); if (p.stage === j.stages.length) p.status = 'won'
  log(p, 'stage', `Moved to ${j.stages[p.stage]?.name ?? j.won.name}`)
}
export function endWith(i: Industry, p: Person, reason: string) {
  const j = journeyOf(i, p), list = p.status === 'won' ? j.keep.losses : p.status === 'open' ? j.stages[p.stage].losses : null; if (!list) throw new Oops('closed')
  const l = list.find(l => l.key === reason); if (!l) throw new Oops('reason')
  log(p, p.status === 'won' ? 'left' : 'lost', `${l.fair ? 'Closed' : p.status === 'won' ? 'Left' : 'Lost'}: ${l.name}`); p.status = p.status === 'won' ? 'left' : 'lost'; p.reason = l.key; p.ended = Date.now()
}
export function bringBack(i: Industry, p: Person) { if (p.status !== 'lost' && p.status !== 'left') throw new Oops('closed'); p.status = p.status === 'left' ? 'won' : 'open'; delete p.reason; delete p.ended; p.went[p.went.length - 1] = p.status === 'open' ? Date.now() : since(p); log(p, 'stage', 'Brought back') }
export function boughtAgain(i: Industry, p: Person) { if (p.status !== 'won') throw new Oops('closed'); p.again.push(Date.now()); p.signals = p.signals.filter(s => s !== 'refill' && s !== 'gap'); log(p, 'again', journeyOf(i, p).keep.mode === 'return' ? 'Bought again' : 'Still with us, confirmed') }
export const note = (p: Person, text: string, kind: 'note' | 'message' = 'note') => log(p, kind, text)
export const DAYS = DAY
