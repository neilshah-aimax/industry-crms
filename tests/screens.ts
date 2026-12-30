// Opens every screen of the built app and checks that each one loads.  Run: npm run test:screens
import { spawn } from 'node:child_process'
import { INDUSTRIES } from '../lib/industries/index.ts'
const PORT = '3988', srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { stdio: 'ignore' }), base = 'http://localhost:' + PORT
let bad = 0, n = 0
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/api/healthz')).ok) break } catch {} await new Promise(r => setTimeout(r, 300)) }
  const cookie = 'visitor=' + crypto.randomUUID(), see = async (p: string) => { const r = await fetch(base + p, { headers: { cookie } }), t = await r.text(); n++; if (r.status !== 200 || t.includes('This page did not load') || t.includes('undefined ') || t.includes('NaN')) { bad++; console.log('BROKEN', p, r.status) } return t }
  await see('/')
  for (const i of INDUSTRIES) {
    for (const p of ['', '/?tab=send', '/?tab=risk', '/people', '/people?show=all&sort=worth&up=1', '/channels?tab=connect', '/people?show=late', '/people?show=risk', '/people?show=lost&page=2', '/people?find=asha&show=all', '/people/new', '/why', ...i.journeys.flatMap(j => [`/pipeline?journey=${j.key}`, `/channels?journey=${j.key}`, `/after?journey=${j.key}`, `/reminders?journey=${j.key}`, `/funnel?journey=${j.key}&days=30`, `/after?journey=${j.key}&mark=${j.keep.marks.at(-1)!.key}`, ...j.stages.map(s => `/funnel?journey=${j.key}&days=all&at=${s.key}`)]), ...i.channels.map(c => `/funnel?channel=${c.key}`)]) await see('/' + i.key + p.replace('/?', '?'))
    for (const show of ['open', 'won', 'lost', 'left', 'risk']) { const id = (await see(`/${i.key}/people?show=${show}`)).match(new RegExp(`/${i.key}/people/(\\w+\\d+)`))?.[1]; if (id) await see(`/${i.key}/people/${id}`) }
  }
} finally { srv.kill() }
console.log(bad ? `${bad} of ${n} screens are broken.` : `All ${n} screens load.`); process.exit(bad ? 1 : 0)
