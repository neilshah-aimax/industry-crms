import { Head, linkTo, Pick, Say, type P } from '@/components/ui'
import { Board } from '@/components/client'
import { open } from '@/lib/open'
import { nudgesFor, stuck } from '@/lib/nudges'
import { since } from '@/lib/people'
import { HOUR } from '@/lib/types'
import { many, rs, span } from '@/lib/words'
export default async function Pipeline({ params, searchParams }: P) {
  const { i, b } = await open(params), sp = await searchParams, path = `/${i.key}/pipeline`, j = i.journeys.find(j => j.key === sp.journey) ?? i.journeys[0], now = Date.now(), l = b.people.filter(p => p.journey === j.key && p.status === 'open')
  const lanes = j.stages.map((s, n) => { const here = l.filter(p => p.stage === n), sorted = [...here].sort((a, c) => since(c) - since(a))
    return { key: `${j.key}.${s.key}`, name: s.name, count: here.length, worth: rs(here.reduce((a, p) => a + p.value, 0)), checks: s.checks?.length ?? 0, cards: sorted.slice(0, 15).map(p => { const n = nudgesFor(i, b, p).filter(x => !p.done[x.id]).sort((a, c) => a.due - c.due)[0], late = stuck(i, p); return { id: p.id, name: p.name, worth: rs(p.value), late, since: `${span((now - since(p)) / HOUR)}${late ? ', too long' : ' here'}`, todo: n ? (n.who === 'team' ? n.text : `Send: ${n.text}`) : 'No reminder left. Decide the next step.' } }) } })
  return <><Say sp={sp} /><Head title="Pipeline" sub={`${many(l.length, 'open lead')}, worth ${rs(l.reduce((a, p) => a + p.value, 0))}. Drag a card to the next stage, or press Move.`}><Pick label="Journey" path={path} sp={sp} name="journey" now={j.key} list={i.journeys.map(j => [j.key, j.name])} /></Head><Board ind={i.key} here={linkTo(path, sp, {})} lanes={lanes} won={j.won.name} /></>
}
