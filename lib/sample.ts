// Invents people for one industry. The same industry always gets the same people, with dates counted back from today.
import { DAY, HOUR, knownFrom, type Industry, type Loss } from './types.ts'
import type { Book, Person } from './people.ts'
import { nudgesFor } from './nudges.ts'
const FIRST = 'Asha Rohan Meena Farhan Kavya Suresh Nisha Imran Priya Anil Zoya Vikram Leela Joseph Ritu Arjun Shabana Manish Tara Deepak Anita Kabir Sneha Ravi Pooja Sameer Divya Harpreet Neha George Isha Mohan Ayesha Nikhil Radha Varun Gauri Salman Usha Tarun'.split(' ')
const LAST = 'Kulkarni Desai Merchant Iyer Fernandes Pillai Joshi Irani Bhatt Nair Sawant Kapadia Rao Sheikh Menon Gill Bose Reddy Chauhan Das'.split(' ')

export function sampleBook(ind: Industry, now = Date.now(), count = 4200): Book {
  let s = [...ind.key].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7)
  const R = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const pick = <T extends { w?: number; share?: number }>(l: T[], more: (x: T) => number = () => 1) => { const g = l.map(x => (x.w ?? x.share ?? 1) * more(x)); let r = R() * g.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= g[i]) < 0) return l[i]; return l[l.length - 1] }
  const between = (a: number, b: number) => a + (b - a) * R() ** 1.6, from = <T>(l: T[]) => l[Math.floor(R() * l.length)]
  const keep = (x: number) => Math.min(0.96, Math.max(0.04, x))
  const why = (l: Loss[], det: Record<string, string>) => pick(l, x => x.when && Object.entries(x.when).some(([k, v]) => det[k] === v) ? 5 : 1).key
  const people: Person[] = []
  for (let n = 0; n < count; n++) {
    const j = pick(ind.journeys), ch = pick(ind.channels.filter(c => !c.only || c.only.includes(j.key)))
    const det: Record<string, string> = {}, val: Record<string, { at?: Record<string, number>; stay?: number }> = {}
    for (const f of ind.details) { if (knownFrom(j, f) < 0) continue; const v = pick(f.values); det[f.key] = v.v; val[f.key] = v }
    const back = R() < 0.42 ? R() * 90 : R() * ind.span, created = now - back * DAY - R() * 3 * HOUR
    const p: Person = {
      id: ind.key.slice(0, 2) + (1000 + n), no: 1000 + n, name: FIRST[(n * 7 + Math.floor(n / 40)) % 40] + ' ' + LAST[(n * 3 + Math.floor(n / 20)) % 20], phone: '+91 00000 ' + String(10000 + n), email: '', journey: j.key, channel: ch.key, place: from(ind.places.list), owner: from(ind.owners), details: det,
      value: Math.round(between(...j.value) / 50) * 50, created, stage: 0, went: [created], status: 'open', again: [], signals: [], done: {}, ok: { messages: R() < 0.9, offers: R() < 0.72 }, log: [{ at: created, kind: 'lead', text: `Came in through ${ch.name}` }], sample: true,
    }
    if (ch.group === 'Business') p.company = from(['Sample Textiles', 'Sample Foods', 'Sample Software', 'Sample Logistics', 'Sample Schools'])
    let t = created
    for (let i = 0; i < j.stages.length; i++) {
      const st = j.stages[i], took = between(...st.days) * DAY
      let go = st.go * (i === j.stages.length - 1 ? 1 : ch.sell ** 0.6); for (const v of Object.values(val)) go *= v.at?.[st.key] ?? 1
      if (R() < keep(go)) { if (t + took > now) break; t += took; p.stage++; p.went.push(t); continue }
      const end = t + took + (0.5 + R() * 1.5) * Math.max(st.sla * HOUR, took * 0.6); if (end > now) break
      p.status = 'lost'; p.ended = end; p.reason = why(st.losses, det); break
    }
    if (p.stage === j.stages.length) {
      p.status = 'won'; let ok = ch.stay; for (const v of Object.values(val)) ok *= v.stay ?? 1
      if (j.keep.mode === 'stay') {
        let last = 0
        for (const m of j.keep.marks) { if (t + m.days * DAY > now) break; if (R() > keep(1 - (1 - m.rate) / ok ** 1.8)) { p.status = 'left'; p.ended = t + (last + (m.days - last) * (0.3 + R() * 0.65)) * DAY; p.reason = why(j.keep.losses, det); break } last = m.days }
      } else {
        const r = R() / ok; let last = 0, hit = false
        for (const m of j.keep.marks) { if (r < m.rate) { let at = t + (last + (m.days - last) * R()) * DAY; hit = true; while (at < now) { p.again.push(at); at += (m.days * 0.5 + 6) * (0.6 + R() * 1.2) * DAY; if (R() < 0.18) break } break } last = m.days }
        const end = t + last * DAY; if (!hit && end < now) { p.status = 'left'; p.ended = end; p.reason = why(j.keep.losses, det) }
      }
      if (p.status === 'won' && R() < 0.24) { const a = pick(j.keep.signals.map(x => ({ ...x, w: 100 - x.w }))); p.signals = [a.key]; if (R() < 0.35) { const b = from(j.keep.signals).key; if (b !== a.key) p.signals.push(b) } }
    }
    people.push(p)
  }
  const book: Book = { industry: ind.key, people, auto: false, off: [], wait: {}, words: {}, connected: [], made: now, next: 1000 + count }
  // The sample team has handled most of what came due, and lets some slip.
  for (const p of people) for (const x of nudgesFor(ind, book, p)) if (x.due < now - 5 * DAY || (x.due < now && R() < (x.due < now - DAY ? 0.93 : 0.6))) p.done[x.id] = x.who === 'customer' ? (p.ok.messages ? 'sent' : 'skipped') : 'done'
  return book
}
