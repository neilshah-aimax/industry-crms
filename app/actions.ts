'use server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { industryOf } from '@/lib/industries/index'
import { readLead, testLead } from '@/lib/inbound'
import { addLead, boughtAgain, bringBack, endWith, moveOn, note, Oops } from '@/lib/leads'
import { nudgesFor } from '@/lib/nudges'
import type { Book, Person } from '@/lib/people'
import { clearBook, openBook, sandboxKey } from '@/lib/store'
import type { Industry } from '@/lib/types'

type Ctx = { i: Industry; b: Book; f: FormData; key: string }
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? '').trim().slice(0, max)
const safe = (p: string, or: string) => /^\/(?![/\\])[^\s\\]*$/.test(p) ? p : or
function say(path: string, k: string, v: string) { const u = new URL(path, 'http://x'); u.searchParams.delete('ok'); u.searchParams.delete('err'); u.searchParams.set(k, v); return u.pathname + u.search + u.hash }
/** Wraps every button: opens this visitor's own sandbox, runs the work, and returns to the page with a message. */
const act = (work: (c: Ctx) => string | { to: string; ok: string }) => async (f: FormData) => {
  const i = industryOf(s(f, 'ind')); if (!i) redirect('/')
  const key = sandboxKey((await headers()).get('x-visitor') ?? 'nobody'), back = safe(s(f, 'back', 500), '/' + i.key); let to: string
  try { const r = work({ i, b: openBook(i, key), f, key }); to = typeof r === 'string' ? say(back, 'ok', r) : say(r.to, 'ok', r.ok) } catch (e) { if (!(e instanceof Oops)) console.error(e); to = say(back, 'err', e instanceof Oops ? e.code : 'read') }
  redirect(to)
}
const who = ({ b, f }: Ctx): Person => { const p = b.people.find(p => p.id === s(f, 'id')); if (!p) throw new Oops('missing'); return p }

export const next = act(c => { const p = who(c); moveOn(c.i, p, c.f.getAll('tick').length); return p.status === 'won' ? 'won' : 'moved' })
export const lose = act(c => { endWith(c.i, who(c), s(c.f, 'reason')); return 'lost' })
export const back = act(c => { bringBack(c.i, who(c)); return 'back' })
export const again = act(c => { boughtAgain(c.i, who(c)); return 'again' })
export const addNote = act(c => { const t = s(c.f, 'text', 1000); if (!t) throw new Oops('read'); note(who(c), t); return 'noted' })
export const settle = act(c => {
  const p = who(c), n = nudgesFor(c.i, c.b, p).find(n => n.id === s(c.f, 'nudge')), how = s(c.f, 'how'); if (!n) throw new Oops('missing')
  if (how === 'skipped') { p.done[n.id] = 'skipped'; return 'skipped' }
  if (n.who === 'customer') { if (n.stop) throw new Oops('read'); p.done[n.id] = 'sent'; note(p, `${n.by}: ${n.text}`, 'message'); return 'sent' }
  p.done[n.id] = 'done'; note(p, `${n.by}: ${n.text}`); return 'done'
})
export const signal = act(c => { const p = who(c), k = s(c.f, 'signal'); p.signals = p.signals.filter(x => x !== k); note(p, 'Dealt with a warning sign'); return 'done' })
export const permission = act(c => { const p = who(c); p.ok = { messages: c.f.get('messages') === 'on', offers: c.f.get('messages') === 'on' && c.f.get('offers') === 'on' }; note(p, `Permission changed. Service messages: ${p.ok.messages ? 'yes' : 'no'}. Offers: ${p.ok.offers ? 'yes' : 'no'}.`); return 'saved' })
export const add = act(c => {
  const { i, f, b } = c, r = addLead(i, b, { name: s(f, 'name', 80), phone: s(f, 'phone', 20), email: '', note: s(f, 'note', 300), ref: '', channel: s(f, 'channel'), journey: s(f, 'journey'), place: s(f, 'place'), owner: s(f, 'owner'), company: s(f, 'company', 80) || undefined, details: Object.fromEntries(i.details.filter(d => d.form && s(f, 'd_' + d.key)).map(d => [d.key, s(f, 'd_' + d.key)])), ok: { messages: f.get('messages') === 'on', offers: f.get('offers') === 'on' }, value: Math.min(1e9, Math.max(0, Number(s(f, 'value')) || 0)) })
  return { to: `/${i.key}/people/${r.person.id}`, ok: r.isNew ? 'added' : 'known' }
})
/** Sends a made-up lead through the same door a real one would use. */
export const sendTest = act(c => {
  const ch = c.i.channels.find(x => x.key === s(c.f, 'channel')); if (!ch?.shape) throw new Oops('missing')
  const r = addLead(c.i, c.b, { ...readLead(ch.shape, testLead(ch, c.b.next)), channel: ch.key, journey: ch.only?.[0] }); return { to: `/${c.i.key}/people/${r.person.id}`, ok: r.isNew ? 'added' : 'known' }
})
export const saveNudge = act(c => {
  const id = s(c.f, 'nudge'), hours = Number(s(c.f, 'hours')), words = s(c.f, 'words', 600); if (!c.i.journeys.some(j => [...j.stages.flatMap(x => x.nudges.map(n => `${j.key}.${x.key}.${n.key}`)), ...j.keep.nudges.map(n => `${j.key}.keep.${n.key}`)].includes(id))) throw new Oops('missing')
  if (!Number.isFinite(hours) || hours < 0 || hours > 9000 || s(c.f, 'hours') === '') throw new Oops('number')
  c.b.wait[id] = hours; if (words) c.b.words[id] = words; c.b.off = c.b.off.filter(x => x !== id); if (c.f.get('on') !== 'on') c.b.off.push(id); return 'saved'
})
export const fresh = act(c => { clearBook(c.i, c.key); return { to: '/' + c.i.key, ok: 'fresh' } })
