'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { startTransition, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { ArrowRight, ChevronsUpDown, ListChecks, Menu, Search, Trash2, X } from 'lucide-react'
import type { Industry } from '@/lib/types'
import { next } from '@/app/actions'
import { Mark, NAV } from './icons'

type Item = [string, string, keyof typeof NAV]
const GROUPS: [string, Item[]][] = [['Work', [['', 'Today', 'today'], ['/pipeline', 'Pipeline', 'pipeline'], ['/people', 'People', 'people']]], ['Insights', [['/funnel', 'Funnel', 'funnel'], ['/channels', 'Channels', 'channels'], ['/after', 'After the sale', 'after']]], ['Set up', [['/reminders', 'Reminders', 'reminders'], ['/why', 'Why it works this way', 'why']]]]
const useAt = (base: string) => { const at = usePathname(); return (h: string) => (h ? at.startsWith(base + h) : at === base) ? 'page' as const : undefined }
const NavLink = ({ base, item: [h, t, k], size = 18 }: { base: string; item: Item; size?: number }) => { const at = useAt(base), I = NAV[k]; return <Link href={base + h} prefetch={false} aria-current={at(h)}><I size={size} aria-hidden />{t}</Link> }
export const Nav = ({ base }: { base: string }) => <nav aria-label="Sections">{GROUPS.map(([g, l]) => <div className="group" key={g}><span>{g}</span>{l.map(x => <NavLink key={x[0]} base={base} item={x} />)}</div>)}</nav>
/** Closes an open menu when someone presses Escape, presses elsewhere, or follows a link. */
function useMenu() {
  const ref = useRef<HTMLDetailsElement>(null), at = usePathname()
  useEffect(() => { if (ref.current) ref.current.open = false }, [at])
  useEffect(() => { const off = (e: Event) => { const d = ref.current; if (d?.open && (e instanceof KeyboardEvent ? e.key === 'Escape' : !d.contains(e.target as Node))) { d.open = false; if (e instanceof KeyboardEvent) d.querySelector('summary')?.focus() } }; addEventListener('pointerdown', off); addEventListener('keydown', off); return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', off) } }, [])
  return ref
}
export type Brief = Pick<Industry, 'key' | 'name' | 'icon'> & { main: string }
export function Switcher({ now, all, hub }: { now: Brief; all: Brief[]; hub: string }) {
  const ref = useMenu(), root = hub.replace(/\/$/, '')
  return <details className="switch" ref={ref}><summary aria-label={`${now.name}. Change industry`}><Mark icon={now.icon} /><span style={{ flex: 1 }}>{now.name}<small>CRM demo</small></span><ChevronsUpDown size={16} aria-hidden /></summary><div className="menu">{all.map(i => <a key={i.key} href={`${root}/${i.key}`} aria-current={i.key === now.key ? 'true' : undefined}><Mark icon={i.icon} colour={i.main} />{i.name}</a>)}<hr /><a href={hub}>About this project</a></div></details>
}
export function Tabbar({ base, children }: { base: string; children: React.ReactNode }) {
  const ref = useMenu(), at = useAt(base), more: Item[] = [...GROUPS[1][1].slice(1), ...GROUPS[2][1]]
  return <nav className="tabbar" aria-label="Main sections">{[...GROUPS[0][1], GROUPS[1][1][0]].map(x => <NavLink key={x[0]} base={base} item={x} size={21} />)}<details ref={ref}><summary aria-current={more.some(x => at(x[0])) ? 'page' : undefined}><Menu size={21} aria-hidden />More</summary><div className="sheet">{more.map(x => <NavLink key={x[0]} base={base} item={x} />)}{children}</div></details></nav>
}
export function Find({ path }: { path: string }) {
  const ref = useRef<HTMLInputElement>(null), go = useRouter()
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); ref.current?.focus() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return <form className="find" role="search" action={path} onSubmit={e => { e.preventDefault(); const q = ref.current!.value.trim(); if (q) go.push(`${path}?show=all&find=${encodeURIComponent(q)}`) }}><Search size={16} aria-hidden /><input ref={ref} name="find" type="search" placeholder="Search by name or phone" aria-label="Search by name or phone" /><input type="hidden" name="show" value="all" /><kbd aria-hidden>/</kbd></form>
}
/** A dropdown that applies itself. */
export function Choose({ name, value, path, label, children }: { name: string; value: string; path: string; label: string; children: React.ReactNode }) {
  const go = useRouter()
  return <select aria-label={label} value={value} onChange={e => { const [p, q] = path.split('?'), u = new URLSearchParams(q); u.delete('page'); if (e.target.value) u.set(name, e.target.value); else u.delete(name); go.push(p + (u.size ? '?' + u : ''), { scroll: false }) }}>{children}</select>
}
export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, set] = useState('')
  return <button type="button" className="ghost" onClick={() => navigator.clipboard.writeText(text).then(() => set('Copied'), () => set('Select the text to copy it'))} onBlur={() => set('')}>{done || label}</button>
}
const SPOT = 'spot'
const hold = () => { try { sessionStorage.setItem(SPOT, JSON.stringify([location.pathname, scrollY])) } catch {} }
/** A button that shows it is working and cannot be pressed twice. */
export function Go({ children, className = 'go', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus()
  return <button className={className} aria-disabled={pending} {...p} onClick={e => { if (pending) e.preventDefault(); else hold() }}>{pending ? 'Working…' : children}</button>
}
/** Says what just happened, and keeps the reader where they were on the page. */
export function Toast({ text, bad }: { text: string; bad?: boolean }) {
  const [on, set] = useState(true)
  useEffect(() => { try { const [p, y] = JSON.parse(sessionStorage.getItem(SPOT) ?? '[]'); sessionStorage.removeItem(SPOT); if (p === location.pathname) requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' })) } catch {} if (bad) return; const t = setTimeout(() => set(false), 7000); return () => clearTimeout(t) }, [bad])
  return on ? <div className={'toast' + (bad ? ' bad' : '')} role={bad ? 'alert' : 'status'}><span>{text}</span><button type="button" aria-label="Close" onClick={() => set(false)}><X size={16} aria-hidden /></button></div> : null
}

export type Card = { id: string; name: string; worth: string; todo: string; since: string; late: boolean }
export type Lane = { key: string; name: string; count: number; worth: string; checks: number; cards: Card[] }
/** The pipeline. A card may be dragged one stage on, or to "lost". The buttons do the same for keyboards and phones. */
export function Board({ ind, here, lanes, won }: { ind: string; here: string; lanes: Lane[]; won: string }) {
  const [held, hold2] = useState<{ id: string; lane: number } | null>(null), [over, setOver] = useState(''), go = useRouter()
  const move = (id: string, lane: number) => { if (lanes[lane].checks) return go.push(`/${ind}/people/${id}#next`); const f = new FormData(); f.set('ind', ind); f.set('back', here); f.set('id', id); hold(); startTransition(() => next(f)) }
  const drop = (n: string, ok: boolean, done: () => void) => ({ onDragOver: (e: React.DragEvent) => { if (ok) { e.preventDefault(); setOver(n) } }, onDragLeave: () => setOver(''), onDrop: (e: React.DragEvent) => { if (!ok) return; e.preventDefault(); setOver(''); hold2(null); done() } })
  const cls = (n: number) => 'lane' + (held ? (n === held.lane + 1 ? ' can' : n === held.lane ? '' : ' no') : '') + (over === String(n) ? ' over' : '')
  return <><div className="board">{lanes.map((l, n) => <section key={l.key} className={cls(n)} aria-label={l.name} {...drop(String(n), held?.lane === n - 1, () => move(held!.id, held!.lane))}><header><div><span>{l.name}</span><span className="dim num">{l.count}</span></div><span className="dim small">{l.worth}</span></header>
    {l.cards.map(c => <article key={c.id} className={'kard' + (held?.id === c.id ? ' up' : '')} draggable onDragStart={e => { e.dataTransfer.setData('text/plain', c.name); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => hold2({ id: c.id, lane: n })) }} onDragEnd={() => { hold2(null); setOver('') }}><div className="top"><Link className="name" draggable={false} href={`/${ind}/people/${c.id}`}>{c.name}</Link><span className="num small dim">{c.worth}</span></div><p>{c.todo}</p><div className="foot">{c.late ? <span className="tag warn">{c.since}</span> : <span className="dim small">{c.since}</span>}<button type="button" className="ghost" aria-label={`Move ${c.name} to ${lanes[n + 1]?.name ?? won}`} onClick={() => move(c.id, n)}>{l.checks ? <><ListChecks size={15} aria-hidden />{l.checks} checks</> : <>Move<ArrowRight size={15} aria-hidden /></>}</button></div></article>)}
    {l.count > l.cards.length && <Link className="small" style={{ padding: '4px 6px' }} href={`/${ind}/people?stage=${l.key}`}>See all {l.count}</Link>}{!l.count && <p className="dim small" style={{ padding: 6 }}>Nobody is here.</p>}</section>)}
    <section className={cls(lanes.length)} aria-label={won} {...drop(String(lanes.length), held?.lane === lanes.length - 1, () => move(held!.id, held!.lane))}><header><div><span>{won}</span></div><span className="dim small">The sale is complete here</span></header></section></div>
    {held && <div className={'bin' + (over === 'bin' ? ' over' : '')} {...drop('bin', true, () => go.push(`/${ind}/people/${held.id}?lose=1#next`))}><Trash2 size={18} aria-hidden />Drop here if we lost them</div>}</>
}
