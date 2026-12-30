'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useFormStatus } from 'react-dom'
export function Tabs({ base, tabs }: { base: string; tabs: [string, string][] }) {
  const at = usePathname()
  return <nav className="tabs" aria-label="Sections">{tabs.map(([h, t]) => <Link key={h} href={base + h} prefetch={false} aria-current={(h ? at.startsWith(base + h) : at === base) ? 'page' : undefined}>{t}</Link>)}</nav>
}
export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, set] = useState('')
  return <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => set('Copied'), () => set('Select the text to copy it'))} onBlur={() => set('')}>{done || label}</button>
}
/** A button that shows it is working and cannot be pressed twice. */
export function Go({ children, className = 'go', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus()
  return <button className={className} aria-disabled={pending} onClick={e => { if (pending) e.preventDefault() }} {...p}>{pending ? 'Working…' : children}</button>
}
