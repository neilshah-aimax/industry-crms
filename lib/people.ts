import type { Industry, Journey } from './types.ts'
export type Entry = { at: number; kind: 'stage' | 'note' | 'message' | 'lost' | 'left' | 'again' | 'lead' | 'signal'; text: string }
export type Person = {
  id: string; no: number; name: string; phone: string; email: string; company?: string
  journey: string; channel: string; place: string; owner: string; details: Record<string, string>
  value: number; created: number
  stage: number                         // position in the journey; stages.length means the sale is complete
  went: number[]                        // when they entered each stage
  status: 'open' | 'won' | 'lost' | 'left'
  ended?: number; reason?: string       // when and why we lost them, before or after the sale
  again: number[]                       // later purchases or visits
  signals: string[]; done: Record<string, 'done' | 'skipped' | 'sent'>
  ok: { messages: boolean; offers: boolean }
  log: Entry[]; sample?: boolean
}
export type Book = { industry: string; people: Person[]; auto: boolean; off: string[]; wait: Record<string, number>; words: Record<string, string>; connected: string[]; made: number; next: number }
export const journeyOf = (i: Industry, p: { journey: string }): Journey => i.journeys.find(j => j.key === p.journey) ?? i.journeys[0]
export const channelOf = (i: Industry, key: string) => i.channels.find(c => c.key === key) ?? i.channels[0]
export const since = (p: Person) => p.went[p.went.length - 1]
export const stageName = (j: Journey, n: number) => j.stages[n]?.name ?? j.won.name
