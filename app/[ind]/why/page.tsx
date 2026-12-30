import { open } from '@/lib/open'
import { span } from '@/lib/words'
import { Head, type P } from '@/components/ui'
export default async function Why({ params }: P) {
  const { i } = await open(params)
  return <div className="read"><Head title="Why it works this way" sub={i.line} />
    <section><h2>Design choices</h2>{i.choices.map(c => <div key={c.what}><h3>{c.what}</h3><p>{c.why}</p></div>)}</section>
    {i.journeys.map(j => <section key={j.key}><h2>{j.name}: what each stage means</h2><div className="panel"><table className="stack"><thead><tr><th>Stage</th><th>Someone is here when</th><th>Alert after</th></tr></thead><tbody>{j.stages.map(s => <tr key={s.key}><td className="lead"><b className="strong">{s.name}</b></td><td data-l="Here when">{s.means}</td><td data-l="Alert" className="num">{span(s.sla)}</td></tr>)}<tr><td className="lead"><b className="strong">{j.won.name}</b></td><td data-l="Here when">{j.won.means}</td><td /></tr></tbody></table></div></section>)}
    <section><h2>Where business customers fit</h2><p>{i.business}</p></section>
    <section><h2>What it is based on</h2>{i.sources.map(s => <div key={s.title}><h3>{s.title}</h3><p>{s.text} <a href={s.url}>{s.from}</a></p></div>)}<p className="dim small">Checked on 30 December 2026. Rules change, so have them reviewed before real use. This is not legal or medical advice.</p></section>
    <section><h2>What is real here, and what is not</h2><p>The stages, reminders, permission checks, lead connections and sums all work. The people, costs and conversion rates are invented, with a few causes planted on purpose to test whether the analysis finds them. Nothing is sent to anyone. The connections have been tested with sample deliveries, not live accounts.</p></section></div>
}
