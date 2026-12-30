// The shape of an industry. Everything that makes a bank different from a restaurant is written in these terms,
// in lib/industries. The engine and the screens never mention an industry by name.
export type By = 'Call' | 'WhatsApp' | 'SMS' | 'Email' | 'App message' | 'In person'
export type Nudge = {
  key: string; after: number            // hours since they entered the stage (or, after the sale, since the sale)
  who: 'team' | 'customer'; by: By
  say: string                           // what the team should do, or the exact message to the customer
  offer?: boolean                       // it promotes something, so it needs permission and polite hours
}
export type Loss = { key: string; name: string; fix: string; w: number; fair?: boolean /* right to let go */; when?: Record<string, string> /* more likely with this detail */ }
export type Stage = {
  key: string; name: string; means: string   // the plain test for being here
  sla: number                                // hours a person should spend here
  go: number; days: [number, number]         // sample data only: share who move on, and how long it takes
  losses: Loss[]; nudges: Nudge[]; checks?: string[] // to tick before anyone can move on
}
export type Mark = { key: string; name: string; days: number; means: string; rate: number }
export type Signal = { key: string; name: string; w: number; act: string }
export type Keep = {
  title: string; lead: string
  mode: 'stay' | 'return'               // stay: still with us at each mark. return: has bought again by each mark
  marks: Mark[]; signals: Signal[]; losses: Loss[]; nudges: Nudge[]
}
export type Journey = { key: string; name: string; about: string; worth: string; value: [number, number]; share: number; stages: Stage[]; won: { name: string; means: string }; keep: Keep }
export type Group = 'Digital' | 'Partners' | 'In person' | 'Phone' | 'Existing customers' | 'Business'
export type Shape = 'meta' | 'google' | 'shopify' | 'call' | 'form'
export type Channel = {
  key: string; name: string; group: Group
  how: 'connector' | 'hand'; app?: string; shape?: Shape
  w: number; cost: number               // share of leads and rupees per lead in the sample data
  sell: number; stay: number            // sample data only: how much better or worse these leads do
  note: string; rule?: string; only?: string[]
}
export type Detail = { key: string; name: string; values: { v: string; w: number; at?: Record<string, number>; stay?: number }[]; form?: boolean; only?: string[]; from?: string[] /* the stage at which we learn this; 'won' means only after the sale */ }
export type Source = { title: string; text: string; from: string; url: string }
export type Industry = {
  key: string; name: string; app: string; host: string; line: string
  person: string; people: string        // what this industry calls a customer
  icon: 'bank' | 'umbrella' | 'growth' | 'bag' | 'heart' | 'food'
  colour: { main: string; deep: string; pale: string }
  owners: string[]; places: { label: string; list: string[] }
  span: number                          // days of sample history
  journeys: Journey[]; channels: Channel[]; details: Detail[]
  business: string                      // how business (B2B) leads fit in
  choices: { what: string; why: string }[]; sources: Source[]
}
/** The position in a journey from which a detail is known. -1 means it does not apply. A thing cannot explain what happened before it. */
export function knownFrom(j: Journey, x: Detail): number {
  if (x.only && !x.only.includes(j.key)) return -1
  if (!x.from) return 0
  if (x.from.includes('won')) return j.stages.length
  return j.stages.findIndex(s => x.from!.includes(s.key))
}
export const HOUR = 36e5, DAY = 864e5

// Short ways to write the lists above.
export const team = (key: string, after: number, by: By, say: string): Nudge => ({ key, after, who: 'team', by, say })
export const tell = (key: string, after: number, by: By, say: string, offer = false): Nudge => ({ key, after, who: 'customer', by, say, offer })
export const loss = (key: string, name: string, w: number, fix: string, more: Partial<Loss> = {}): Loss => ({ key, name, w, fix, ...more })
export const d = (n: number) => n * 24
