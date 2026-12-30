import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { River } from '@/components/ui'
import { Mark } from '@/components/icons'
import { INDUSTRIES } from '@/lib/industries/index'
import type { Journey } from '@/lib/types'
/** The shape of a journey, from the share who move on at each stage. */
const shape = (j: Journey) => { let n = 1000; const rows = j.stages.map(s => { const reached = n, moved = Math.round(n * s.go); n = moved; return { key: s.key, reached, moved, open: 0, lost: reached - moved } }); return { rows, won: n } }
export default function Home() {
  return <main className="home"><div className="stackv" style={{ gap: 18 }}><h1>One CRM engine, shaped for six industries</h1><p className="lead">Each one follows a person from first enquiry to loyal customer, tells the team what to do next, and shows where people are lost and why.</p></div>
    <div className="works">{INDUSTRIES.map(i => { const j = i.journeys[0], s = shape(j), c = i.colour; return <Link className="work" key={i.key} href={'/' + i.key} style={{ '--main': c.main, '--deep': c.deep, '--pale': c.pale } as React.CSSProperties}><div className="stackv"><div className="person"><Mark icon={i.icon} /><h2>{i.name}</h2></div><p>{i.line}</p><span className="cta">Open the demo <ArrowRight size={16} aria-hidden /></span></div><div><River rows={s.rows} won={s.won} tall={130} tight label={`${j.name}: from ${j.stages[0].name} to ${j.won.name}`} /><div className="ends"><span>{j.stages[0].name}</span><span>{j.won.name}</span></div></div></Link> })}</div>
    <section className="stackv"><h2>Also by Neil Shah</h2><p><a href="https://community-crm-demo.vercel.app">Community CRM</a>: events, attendance and retention for a 55+ community, with a full database and sign-in.</p><p><a href="https://riya-voice-agent.vercel.app">Riya</a>: a voice agent that sells credit cards in four Indian languages.</p><p className="dim">Everyone and every number in these demos is invented. <a href="https://github.com/neilshah-aimax/industry-crms">See the code</a>.</p></section></main>
}
