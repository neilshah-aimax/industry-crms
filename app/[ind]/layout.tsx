import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Form, Go } from '@/components/ui'
import { Find, Nav, Switcher, Tabbar, type Brief } from '@/components/client'
import { fresh } from '@/app/actions'
import { open } from '@/lib/open'
import { HUB } from '@/lib/words'
import { INDUSTRIES, industryOf } from '@/lib/industries/index'
import type { Industry } from '@/lib/types'
export async function generateMetadata({ params }: { params: Promise<{ ind: string }> }) { const i = industryOf((await params).ind); return { title: i?.app ?? 'Not found', description: i?.line } }
const brief = (i: Industry): Brief => ({ key: i.key, name: i.name, icon: i.icon, main: i.colour.main })
export default async function Shell({ params, children }: { params: Promise<{ ind: string }>; children: React.ReactNode }) {
  const { i } = await open(params), c = i.colour, base = '/' + i.key, all = INDUSTRIES.map(brief)
  const note = <div className="note"><span>All {i.people} here are invented. Only you see this copy, and it clears within two hours. Please do not enter real details.</span><Form i={i} action={fresh}><Go className="plain">Start fresh</Go></Form></div>
  return <div className="app" style={{ '--main': c.main, '--deep': c.deep, '--pale': c.pale } as React.CSSProperties}>
    <aside className="side"><Switcher now={brief(i)} all={all} hub={HUB} /><Nav base={base} />{note}</aside>
    <div><div className="bar"><Find path={base + '/people'} /><Link className="btn go push" href={base + '/people/new'} aria-label="Add a lead"><Plus size={17} aria-hidden /><span>Add a lead</span></Link></div>
      <main><div className="only-small"><Switcher now={brief(i)} all={all} hub={HUB} /></div>{children}</main></div>
    <Tabbar base={base}>{note}</Tabbar></div>
}
