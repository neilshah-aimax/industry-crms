import Link from 'next/link'
import { headers } from 'next/headers'
import { Ban, Check, ChevronRight } from 'lucide-react'
import type { Industry, Loss } from '@/lib/types'
import type { Cause } from '@/lib/funnel'
import type { Due } from '@/lib/nudges'
import { journeyOf, stageName, type Person } from '@/lib/people'
import { ERR, OK, many, pct, span } from '@/lib/words'
import { settle } from '@/app/actions'
import { Go, Toast } from './client'
import { Way } from './icons'
export { Choose, Copy, Go } from './client'
export type SP = Promise<Record<string, string | undefined>>
export type P = { params: Promise<{ ind: string }>; searchParams: SP }
/** A form that knows its industry and returns to the page it was on. */
export async function Form({ i, action, children, className, hidden = {} }: { i: Industry; action: (f: FormData) => Promise<void>; children: React.ReactNode; className?: string; hidden?: Record<string, string> }) {
  const here = (await headers()).get('x-path') ?? '/'
  return <form action={action} className={className}><input type="hidden" name="ind" value={i.key} /><input type="hidden" name="back" value={here} />{Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}{children}</form>
}
export function Say({ sp }: { sp: Record<string, string | undefined> }) {
  const bad = sp.err ? ERR[sp.err] : undefined, text = bad ?? (sp.ok ? OK[sp.ok] : undefined)
  return text ? <Toast key={Date.now()} text={text} bad={!!bad} /> : null
}
export const Head = ({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) => <div className="head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</div>
export const Who = ({ i, p }: { i: Industry; p: Person }) => <Link className="name" href={`/${i.key}/people/${p.id}`}>{p.name}</Link>
export const Face = ({ p, big }: { p: Person; big?: boolean }) => <span className={'face' + (big ? ' big' : '')} aria-hidden>{p.name.split(/\s+/).slice(0, 2).map(x => x[0]?.toUpperCase()).join('')}</span>
export const Badge = ({ i, p }: { i: Industry; p: Person }) => p.status === 'lost' ? <span className="tag bad">Lost</span> : p.status === 'left' ? <span className="tag">Left</span> : <span className={'tag ' + (p.status === 'won' ? 'good' : 'stage')}>{stageName(journeyOf(i, p), p.stage)}</span>
export const Chev = () => <ChevronRight size={16} className="chev" aria-hidden />
/** Links that change one setting in the address and keep the rest. */
export const linkTo = (path: string, now: Record<string, string | undefined>, change: Record<string, string>) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries({ ...now, ...change })) if (v && k !== 'ok' && k !== 'err') q.set(k, v); const s = q.toString(); return s ? path + '?' + s : path }
export const Pick = ({ path, sp, name, list, now, label }: { path: string; sp: Record<string, string | undefined>; name: string; list: [string, string][]; now: string; label: string }) => <nav className="seg" aria-label={label}>{list.map(([k, t]) => <Link key={k} scroll={false} aria-current={now === k ? 'true' : undefined} href={linkTo(path, sp, { [name]: k })}>{t}</Link>)}</nav>
export const Views = ({ list, now, label }: { list: [string, string, number | null, string][]; now: string; label: string }) => <nav className="views" aria-label={label}>{list.map(([k, t, n, href]) => <Link key={k} scroll={false} href={href} aria-current={k === now ? 'true' : undefined}>{t}{n !== null && <span>{n.toLocaleString('en-IN')}</span>}</Link>)}</nav>

type Step = { key: string; reached: number; moved: number; open: number; lost: number }
/** The whole journey as one stream. Its height is the number of people. Losses fall away at the stage where they happen. */
export function River({ rows, won, at, label, tall = 190, tight }: { rows: Step[]; won: number; at?: string; label: string; tall?: number; tight?: boolean }) {
  const W = 160, top = Math.max(1, rows[0].reached), h = (n: number) => (n / top) * tall, end = tall + 34, pad = 14
  return <svg className="river" viewBox={`${tight ? 14 : 0} 0 ${W * rows.length + (tight ? 8 : W)} ${end + pad}`} role="img" aria-label={label}>
    {at && <rect className="sel" x={rows.findIndex(r => r.key === at) * W} y={0} width={W} height={end + pad} />}
    {rows.map((r, n) => { const x = n * W, a = x + 21, m = h(r.moved), o = h(r.open), y = pad + m + o, w = Math.min(W - 40, h(r.lost)), e = Math.min(x + W - 8, a + w + 34), B = end + pad
      return <g key={r.key}><rect className="m" x={a} y={pad} width={W - 7} height={m} />{r.open > 0 && <rect className="o" x={a} y={pad + m} width={26} height={o} />}{r.lost > 0 && <path className="l" d={`M${a} ${y}C${e} ${y} ${e} ${y} ${e} ${B}L${e - w} ${B}C${e - w} ${y + h(r.lost)} ${e - w} ${y + h(r.lost)} ${a} ${y + h(r.lost)}Z`} />}<rect className="n" x={x + 14} y={pad} width={7} height={Math.max(2, h(r.reached))} rx={2} /></g> })}
    <rect className="n" x={rows.length * W + 14} y={pad} width={7} height={Math.max(2, h(won))} rx={2} /></svg>
}
export function Reasons({ list, total }: { list: (Loss & { n: number })[]; total: number }) {
  if (!list.length) return <p className="dim">Nobody was lost here in this period.</p>
  const top = Math.max(...list.map(l => l.n))
  return <div>{list.map(l => <div className={'reason' + (l.fair ? ' fair' : '')} key={l.key}><div><b className="strong">{l.name}</b><span className="num">{l.n} <span className="dim">({pct(l.n / total)})</span></span></div><i style={{ width: (l.n / top) * 100 + '%' }} /><p>{l.fair && <b>Right to let go. </b>}{l.fix}</p></div>)}</div>
}
export function Causes({ list, bad, people }: { list: Cause[]; bad: string; people: string }) {
  if (!list.length) return <p className="dim pad">No detail stands out clearly enough. Either the losses are spread evenly, or there are too few people to tell.</p>
  return <><table className="stack"><thead><tr><th>Detail</th><th className="end">{bad}</th><th className="end">Everyone else</th><th className="end">Extra lost</th></tr></thead><tbody>{list.slice(0, 5).map(c => <tr key={c.detail + c.value}><td className="lead"><b className="strong">{c.value}</b><br /><span className="dim small">{c.detail}, {many(c.n, people.replace(/s$/, ''), people)}</span></td><td data-l={bad} className="end num"><b className="strong">{pct(c.rate)}</b></td><td data-l="Everyone else" className="end num">{pct(c.rest)}</td><td data-l="Extra lost" className="end num">about {c.extra}</td></tr>)}</tbody></table><p className="dim small pad">These go together with losing people more often than luck would explain. That is a strong hint of the cause, not proof. Try a fix with half the leads and compare.</p></>
}
export function Task({ i, n, named = true }: { i: Industry; n: Due; named?: boolean }) {
  const msg = n.who === 'customer'
  return <li><span className="kind"><Way by={n.by} /></span><div><div className="row">{named ? <Who i={i} p={n.person} /> : <b className="strong">{msg ? n.by + ' message' : n.by}</b>}{named && <Badge i={i} p={n.person} />}{n.late >= 1 && <span className="dim small">due {span(n.late)} ago</span>}</div><p className={msg ? 'speech' : ''}>{n.text}</p>{n.stop && <p className="held"><Ban size={15} aria-hidden />{n.stop}</p>}</div>
    <div className="acts">{!n.stop && <Form i={i} action={settle} hidden={{ id: n.person.id, nudge: n.id, how: 'done' }}><Go className=""><Check size={15} aria-hidden />{msg ? 'Send' : 'Done'}</Go></Form>}<Form i={i} action={settle} hidden={{ id: n.person.id, nudge: n.id, how: 'skipped' }}><Go className="ghost">Skip</Go></Form></div></li>
}
