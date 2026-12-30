import { Form, Go, Say, type P } from '@/components/ui'
import { add } from '@/app/actions'
import { open } from '@/lib/open'
export default async function New({ params, searchParams }: P) {
  const { i } = await open(params), sp = await searchParams, groups = [...new Set(i.channels.map(c => c.group))]
  return <><Say sp={sp} /><h1>Add a lead</h1><Form i={i} action={add} className="card"><div className="form"><label>Name<input name="name" required maxLength={80} /></label><label>Phone<input name="phone" inputMode="tel" required placeholder="10 digits" /></label>
    <label>Interested in<select name="journey">{i.journeys.map(j => <option key={j.key} value={j.key}>{j.name}</option>)}</select></label>
    <label>How they reached us<select name="channel" defaultValue={sp.channel}>{groups.map(g => <optgroup key={g} label={g}>{i.channels.filter(c => c.group === g).map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</optgroup>)}</select></label>
    <label>{i.places.label}<select name="place"><option value="">Not known</option>{i.places.list.map(x => <option key={x}>{x}</option>)}</select></label><label>Who looks after them<select name="owner">{i.owners.map(x => <option key={x}>{x}</option>)}</select></label>
    {i.details.filter(d => d.form).map(d => <label key={d.key}>{d.name}<select name={'d_' + d.key}><option value="">Not asked yet</option>{d.values.map(v => <option key={v.v}>{v.v}</option>)}</select></label>)}
    <label>Company, for business leads<input name="company" maxLength={80} /></label><label>Worth, in rupees<input name="value" type="number" min="0" placeholder="Leave empty to estimate" /></label><label className="wide">Note<input name="note" maxLength={300} /></label></div>
    <h2>Their permission</h2><label className="tick"><input type="checkbox" name="messages" />They agreed to service messages</label><label className="tick"><input type="checkbox" name="offers" />They also agreed to offers</label><div><Go>Add this lead</Go></div></Form></>
}
