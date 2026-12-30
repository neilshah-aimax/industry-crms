// Turns what each outside app sends into one simple lead. Unknown fields are ignored and nothing is guessed.
import type { Channel, Shape } from './types.ts'
export type Lead = { name: string; phone: string; email: string; note: string; ref: string }
const s = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, 300) : ''
const key = (k: string) => k.toLowerCase().replace(/[^a-z]/g, '')
const NAME = ['fullname', 'name', 'customername', 'leadname', 'patientname', 'guestname'], PHONE = ['phonenumber', 'phone', 'mobile', 'mobilenumber', 'contactnumber', 'whatsappnumber', 'callfrom', 'from'], MAIL = ['email', 'emailaddress', 'useremail']

export function cleanPhone(v: string): string {
  let n = v.replace(/[^\d+]/g, ''); if (n.startsWith('00')) n = '+' + n.slice(2)
  const bare = n.replace(/\D/g, '')
  if (n.startsWith('+') && !n.startsWith('+91')) return bare.length >= 8 && bare.length <= 15 ? '+' + bare : ''
  const ten = bare.length === 11 && bare[0] === '0' ? bare.slice(1) : bare.length === 12 && bare.startsWith('91') ? bare.slice(2) : bare
  return ten.length === 10 ? `+91 ${ten.slice(0, 5)} ${ten.slice(5)}` : ''
}
function pull(flat: Record<string, string>, ref = ''): Lead {
  const by = Object.fromEntries(Object.entries(flat).map(([k, v]) => [key(k), v])), one = (l: string[]) => l.map(k => by[k]).find(Boolean) ?? ''
  const name = one(NAME) || [by.firstname, by.lastname].filter(Boolean).join(' '), used = new Set([...NAME, ...PHONE, ...MAIL, 'firstname', 'lastname', 'id', 'key'])
  return { name: name.slice(0, 80), phone: cleanPhone(one(PHONE)), email: one(MAIL).slice(0, 120), ref, note: Object.entries(flat).filter(([k, v]) => v && !used.has(key(k))).slice(0, 8).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(', ').slice(0, 500) }
}
export function readLead(shape: Shape, b: any): Lead {
  if (!b || typeof b !== 'object') throw new Error('Nothing readable was sent.')
  if (shape === 'meta') { // Meta lead ads: the answers sit in field_data as a list of names and values.
    const x = b.field_data ? b : b.entry?.[0]?.changes?.[0]?.value ?? {}; if (!Array.isArray(x.field_data)) throw new Error('Meta sent only a lead number. Fetch its field_data with your page token first.')
    return pull(Object.fromEntries(x.field_data.map((f: any) => [s(f?.name), s(f?.values?.[0])])), s(x.id ?? x.leadgen_id))
  }
  if (shape === 'google') { if (!Array.isArray(b.user_column_data)) throw new Error('This is not a Google lead form.'); return pull(Object.fromEntries(b.user_column_data.map((c: any) => [s(c?.column_id || c?.column_name), s(c?.string_value)])), s(b.lead_id)) }
  if (shape === 'shopify') { const c = b.customer ?? {}, a = b.shipping_address ?? b.billing_address ?? {}; return { ...pull({ first_name: s(c.first_name || a.first_name), last_name: s(c.last_name || a.last_name), phone: s(b.phone || c.phone || a.phone), email: s(b.email || c.email) }, s(b.id)), note: Array.isArray(b.line_items) ? 'Basket: ' + b.line_items.slice(0, 5).map((l: any) => s(l?.title)).filter(Boolean).join(', ') : '' } }
  return pull(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, s(v)])), s(b.id ?? b.CallSid))
}
/** A made-up delivery in the outside app's own format, for the "Send a test lead" button. */
export function testLead(c: Channel, n: number): any {
  const first = ['Aarav', 'Sana', 'Kiran', 'Jaya'][n % 4], last = ['Test', 'Sample'][n % 2], phone = '+9100000' + String(20000 + n), at = c.name
  if (c.shape === 'meta') return { id: 'test-' + n, form_id: 'test-form', field_data: [{ name: 'full_name', values: [`${first} ${last}`] }, { name: 'phone_number', values: [phone] }, { name: 'best_time_to_call', values: ['After 6 pm'] }] }
  if (c.shape === 'google') return { lead_id: 'test-' + n, is_test: true, user_column_data: [{ column_id: 'FULL_NAME', string_value: `${first} ${last}` }, { column_id: 'PHONE_NUMBER', string_value: phone }, { column_id: 'CITY', string_value: 'Mumbai' }] }
  if (c.shape === 'shopify') return { id: 'test-' + n, email: '', phone, customer: { first_name: first, last_name: last }, line_items: [{ title: 'Sample face wash' }] }
  if (c.shape === 'call') return { CallSid: 'test-' + n, CallFrom: phone, CallType: 'missed' }
  return { name: `${first} ${last}`, mobile: phone, source: at, message: 'Please call me back' }
}
