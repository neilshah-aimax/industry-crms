import Link from 'next/link'
import { headers } from 'next/headers'
import type { Industry, Loss } from '@/lib/types'
import type { Cause } from '@/lib/funnel'
import type { Due } from '@/lib/nudges'
import type { Person } from '@/lib/people'
import { ERR, OK, many, pct, span } from '@/lib/words'
import { settle } from '@/app/actions'
import { Go } from './client'
export { Copy, Go } from './client'
export type SP = Promise<Record<string, string | undefined>>
export type P = { params: Promise<{ ind: string }>; searchParams: SP }
/** A form that knows its industry and returns to the page it was on. */
export async function Form({ i, action, children, className, hidden = {} }: { i: Industry; action: (f: FormData) => Promise<void>; children: React.ReactNode; className?: string; hidden?: Record<string, string> }) {
  const here = (await headers()).get('x-path') ?? '/'
  return <form action={action} className={className}><input type="hidden" name="ind" value={i.key} /><input type="hidden" name="back" value={here} />{Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}{children}</form>
}
export function Say({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.err && ERR[sp.err]) return <p className="msg bad" role="alert">{ERR[sp.err]}</p>
  return sp.ok && OK[sp.ok] ? <p className="msg" role="status">{OK[sp.ok]}</p> : null
}
export const Who = ({ i, p }: { i: Industry; p: Person }) => <Link className="name" href={`/${i.key}/people/${p.id}`}>{p.name}</Link>
/** Links that change one setting in the address and keep the rest. */
export const linkTo = (path: string, now: Record<string, string | undefined>, change: Record<string, string>) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries({ ...now, ...change })) if (v && k !== 'ok' && k !== 'err') q.set(k, v); const s = q.toString(); return s ? path + '?' + s : path }
export const Pick = ({ path, sp, name, list, now }: { path: string; sp: Record<string, string | undefined>; name: string; list: [string, string][]; now: string }) => <div className="tabs2">{list.map(([k, t]) => <Link key={k} className={'btn ' + (now === k ? 'on' : '')} aria-current={now === k ? 'true' : undefined} href={linkTo(path, sp, { [name]: k })}>{t}</Link>)}</div>
export function Reasons({ list, total }: { list: (Loss & { n: number })[]; total: number }) {
  if (!list.length) return <p className="dim">Nobody was lost here in this period.</p>
  const top = Math.max(...list.map(l => l.n))
  return <div>{list.map(l => <div className={'reason' + (l.fair ? ' fair' : '')} key={l.key}><div><b className="name">{l.name}</b><span className="num">{l.n} <span className="dim">({pct(l.n / total)})</span></span></div><i className="len" style={{ width: (l.n / top) * 100 + '%' }} /><span>{l.fair && <b className="dim">Right to let go. </b>}{l.fix}</span></div>)}</div>
}
export function Causes({ list, bad, people }: { list: Cause[]; bad: string; people: string }) {
  if (!list.length) return <p className="dim">No detail stands out clearly enough. Either the losses are spread evenly, or there are too few people to tell.</p>
  return <><table className="stack"><thead><tr><th>Detail</th><th>{bad}</th><th>Everyone else</th><th>Extra people lost</th></tr></thead><tbody>{list.slice(0, 5).map(c => <tr key={c.detail + c.value}><td data-l="Detail"><b className="name">{c.value}</b><br /><span className="dim small">{c.detail}, {many(c.n, people.replace(/s$/, ''), people)}</span></td><td data-l={bad}><b>{pct(c.rate)}</b></td><td data-l="Others">{pct(c.rest)}</td><td data-l="Extra">about {c.extra}</td></tr>)}</tbody></table><p className="dim small">These go together with losing people more often than luck would explain. That is a strong hint of the cause, not proof. Try a fix with half the leads and compare.</p></>
}
export async function Task({ i, n }: { i: Industry; n: Due }) {
  return <div className="task"><div><Who i={i} p={n.person} /> <span className="dim small">{n.by}{n.late > 0 ? `, ${span(n.late)} late` : ''}</span><p className={n.who === 'customer' ? 'quote' : ''}>{n.text}</p>{n.stop && <p className="rule small">{n.stop}</p>}</div>
    <div className="acts"><Form i={i} action={settle} hidden={{ id: n.person.id, nudge: n.id, how: 'done' }}>{!n.stop && <Go>{n.who === 'customer' ? 'Send' : 'Done'}</Go>}</Form><Form i={i} action={settle} hidden={{ id: n.person.id, nudge: n.id, how: 'skipped' }}><Go className="">Skip</Go></Form></div></div>
}
