import Link from 'next/link'
import { Form, Go, Say, Task, Who, type P } from '@/components/ui'
import { signal } from '@/app/actions'
import { open } from '@/lib/open'
import { dueNow, risk, stuck } from '@/lib/nudges'
import { firstToFix, funnel } from '@/lib/funnel'
import { journeyOf } from '@/lib/people'
import { DAY } from '@/lib/types'
import { low, many, pct, rs } from '@/lib/words'
export default async function Today({ params, searchParams }: P) {
  const { i, b } = await open(params), sp = await searchParams, due = dueNow(i, b), team = due.filter(n => n.who === 'team'), send = due.filter(n => n.who === 'customer' && !n.stop), held = due.filter(n => n.stop), late = b.people.filter(p => stuck(i, p)).length, cut = Date.now() - 90 * DAY
  const watch = b.people.filter(p => p.status === 'won' && p.signals.length).sort((a, c) => risk(i, c) * Math.log10(c.value + 10) - risk(i, a) * Math.log10(a.value + 10))
  const leaks = i.journeys.map(j => { const rows = funnel(j, b.people.filter(p => p.journey === j.key && p.created > cut)), r = firstToFix(rows); return { j, r } })
  const many2 = team.length + send.length
  return <><Say sp={sp} /><div className="stackv"><h1>{many2 ? `${many(many2, 'person', 'people')} to reach today` : 'Everyone has been reached'}</h1><p className="dim">{i.line}</p></div>
    <div className="nums"><a href="#team"><b>{team.length}</b>for the team</a><a href="#send"><b>{send.length}</b>messages ready</a><Link href={`/${i.key}/people?show=late`}><b>{late}</b>waiting too long</Link><a href="#watch"><b>{watch.length}</b>{i.people} at risk</a></div>
    <div className="two">{leaks.map(({ j, r }) => <section className="card" key={j.key}><p className="dim small">{j.name}, leads from the last 90 days</p><h2>Fix “{r.name}” first</h2><p>{pct(r.rate === null ? null : 1 - r.rate)} leave here. Keeping the ones we could have kept would be worth about {rs(r.prize)}.</p><Link href={`/${i.key}/funnel?journey=${j.key}&at=${r.key}`}>See why, and what to fix</Link></section>)}</div>
    <section className="card" id="team"><h2>For the team</h2>{team.length ? <div>{team.slice(0, 12).map(n => <Task key={n.person.id + n.id} i={i} n={n} />)}</div> : <p className="dim">Nothing is waiting.</p>}{team.length > 12 && <p className="dim">{many(team.length - 12, 'more task')} will appear as you finish these.</p>}</section>
    <section className="card" id="send"><h2>Messages ready to send</h2><p className="dim small">Written for each person and the stage they are at. In this demo, pressing Send only records it.</p>{send.length ? <div>{send.slice(0, 8).map(n => <Task key={n.person.id + n.id} i={i} n={n} />)}</div> : <p className="dim">Nothing is waiting.</p>}{held.length > 0 && <details><summary>{many(held.length, 'message')} held back</summary><div className="body">{held.slice(0, 10).map(n => <p key={n.person.id + n.id}><Who i={i} p={n.person} />: {n.stop}</p>)}</div></details>}</section>
    <section className="card" id="watch"><h2>{i.people[0].toUpperCase() + i.people.slice(1)} who may leave</h2>{watch.length ? <div>{watch.slice(0, 8).map(p => { const j = journeyOf(i, p); return <div className="task" key={p.id}><div><Who i={i} p={p} /> <span className="dim small">{low(j.worth)} {rs(p.value)}</span>{p.signals.map(k => { const s = j.keep.signals.find(s => s.key === k)!; return <p key={k}><b>{s.name}.</b> {s.act}</p> })}</div><Form i={i} action={signal} hidden={{ id: p.id, signal: p.signals[0] }}><Go className="">Dealt with</Go></Form></div> })}</div> : <p className="dim">No warning signs.</p>}</section></>
}
