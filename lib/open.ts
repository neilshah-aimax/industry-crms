import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { industryOf } from './industries/index.ts'
import { openBook, sandboxKey } from './store.ts'
export async function open(params: Promise<{ ind: string }>) {
  const i = industryOf((await params).ind); if (!i) notFound()
  const key = sandboxKey((await headers()).get('x-visitor') ?? 'nobody'); return { i, key, b: openBook(i, key) }
}
