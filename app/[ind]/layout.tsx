import Link from 'next/link'
import { Form, Go } from '@/components/ui'
import { Tabs } from '@/components/client'
import { fresh } from '@/app/actions'
import { open } from '@/lib/open'
import { HUB } from '@/lib/words'
import { industryOf } from '@/lib/industries/index'
export async function generateMetadata({ params }: { params: Promise<{ ind: string }> }) { const i = industryOf((await params).ind); return { title: i?.app ?? 'Not found', description: i?.line } }
export default async function Shell({ params, children }: { params: Promise<{ ind: string }>; children: React.ReactNode }) {
  const { i } = await open(params), c = i.colour
  return <div style={{ '--peri': c.main, '--peri-deep': c.deep, '--peri-pale': c.pale, '--coral': c.go } as React.CSSProperties}>
    <aside className="demo"><div className="wrap"><span>Demo with invented {i.people}. This copy is yours alone and clears within two hours. Please do not enter real details.</span><Form i={i} action={fresh}><Go className="plain">Start fresh</Go></Form></div></aside>
    <header className="top"><div className="wrap"><div className="row between" style={{ paddingTop: 12 }}><Link className="brand" href={'/' + i.key}>{i.name} <span>CRM</span></Link><a href={HUB} className="small">All six industries</a></div>
      <Tabs base={'/' + i.key} tabs={[['', 'Today'], ['/people', 'People'], ['/funnel', 'Funnel'], ['/channels', 'Channels'], ['/after', 'After the sale'], ['/reminders', 'Reminders'], ['/why', 'Why it works this way']]} /></div></header>
    <main className="wrap">{children}</main></div>
}
