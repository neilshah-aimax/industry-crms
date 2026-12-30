// Runs before every page: gives each visitor a private sandbox, sends each web address to its own industry, and sets browser protections.
import { NextResponse, type NextRequest } from 'next/server'
import { INDUSTRIES } from './lib/industries/index.ts'
export function proxy(req: NextRequest) {
  const host = req.headers.get('host') ?? '', home = INDUSTRIES.find(i => host.startsWith(i.host + '.'))
  if (home && req.nextUrl.pathname === '/') return NextResponse.redirect(new URL('/' + home.key, req.url))
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64'), dev = process.env.NODE_ENV !== 'production'
  const old = req.cookies.get('visitor')?.value, visitor = old && /^[0-9a-f-]{36}$/.test(old) ? old : crypto.randomUUID()
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`
  const h = new Headers(req.headers); h.set('content-security-policy', csp); h.set('x-nonce', nonce); h.set('x-visitor', visitor); h.set('x-path', req.nextUrl.pathname + req.nextUrl.search)
  const r = NextResponse.next({ request: { headers: h } })
  if (visitor !== old) r.cookies.set('visitor', visitor, { httpOnly: true, sameSite: 'lax', secure: !!process.env.VERCEL, path: '/', maxAge: 86400 })
  for (const [k, v] of [['content-security-policy', csp], ['x-content-type-options', 'nosniff'], ['x-frame-options', 'DENY'], ['referrer-policy', 'same-origin'], ['permissions-policy', 'camera=(), microphone=(), geolocation=()'], ['strict-transport-security', 'max-age=31536000; includeSubDomains'], ['cache-control', 'no-store']]) r.headers.set(k, v)
  return r
}
export const config = { matcher: ['/((?!_next/static|_next/image|icon.svg|api/).*)'] }
