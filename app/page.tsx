import Link from 'next/link'
import { INDUSTRIES } from '@/lib/industries/index'
export default function Home() {
  return <main className="wrap"><div className="stackv" style={{ maxWidth: 780 }}><h1>One CRM engine, shaped for six industries</h1><p>Each one follows a person from first enquiry to loyal customer, reminds the team what to do at every stage, and shows where people are lost and why. What changes is what counts as a sale, what a good ending is, and what the rules forbid.</p></div>
    <div className="tiles">{INDUSTRIES.map(i => <Link className="tile" key={i.key} href={'/' + i.key} style={{ '--c': i.colour.main, '--d': i.colour.deep } as React.CSSProperties}><h2>{i.name}</h2><p>{i.line}</p><p className="dim small">{i.journeys.map(j => j.name).join(' · ')}</p><strong>Open the demo</strong></Link>)}</div>
    <section className="card"><h2>Also by Neil Shah</h2><p><a href="https://community-crm-demo.vercel.app">Community CRM</a>: events, attendance and retention for a 55+ community, with a full database and sign-in.</p><p><a href="https://riya-voice-agent.vercel.app">Riya</a>: a voice agent that sells credit cards in four Indian languages.</p><p className="dim">Everyone and every number in these demos is invented. <a href="https://github.com/neilshah-aimax/industry-crms">See the code</a>.</p></section></main>
}
