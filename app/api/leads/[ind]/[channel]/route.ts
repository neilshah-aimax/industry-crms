// Where outside apps send leads. The key in the address belongs to one visitor's sandbox.
import { industryOf } from '@/lib/industries/index'
import { readLead } from '@/lib/inbound'
import { addLead } from '@/lib/leads'
import { findBook } from '@/lib/store'
type P = { params: Promise<{ ind: string; channel: string }> }
const no = (status: number, why: string) => Response.json({ ok: false, why }, { status })
export async function POST(req: Request, { params }: P) {
  const { ind, channel } = await params, i = industryOf(ind), ch = i?.channels.find(c => c.key === channel); if (!i || !ch?.shape) return no(404, 'There is no such connection.')
  const text = await req.text(); if (text.length > 20000) return no(413, 'Too much was sent.')
  const book = findBook(i, new URL(req.url).searchParams.get('key') ?? ''); if (!book) return no(403, 'Wrong key, or this demo sandbox is not open. Open the demo page first.')
  let body: unknown; try { body = req.headers.get('content-type')?.includes('form') ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text) } catch { return no(400, 'This is not readable JSON.') }
  try { const r = addLead(i, book, { ...readLead(ch.shape, body), channel: ch.key }); return Response.json({ ok: true, person: r.person.id, already_known: !r.isNew }) } catch (e: any) { return no(422, e.code === 'phone' ? 'No usable phone number or email was found.' : e.code ? 'This sandbox is full.' : e.message) }
}
/** Meta checks the address once by asking us to repeat a number. */
export async function GET(req: Request, { params }: P) {
  const { ind } = await params, q = new URL(req.url).searchParams, i = industryOf(ind), say = q.get('hub.challenge') ?? ''
  return i && findBook(i, q.get('hub.verify_token') ?? '') && /^\w{1,40}$/.test(say) ? new Response(say) : no(403, 'Send leads here with POST.')
}
