// Each visitor gets a private sandbox in memory, so nobody sees what another visitor types. It clears after two hours.
// A real installation would replace this one file with a database.
import { createHash } from 'node:crypto'
import type { Industry } from './types.ts'
import { sampleBook } from './sample.ts'
import type { Book } from './people.ts'
const g = globalThis as unknown as { __books?: Map<string, { book: Book; used: number }> }
const books = (g.__books ??= new Map())
const LIFE = 2 * 36e5, MOST = 60
export const sandboxKey = (visitor: string) => createHash('sha256').update('sandbox:' + visitor).digest('hex').slice(0, 16)
export function openBook(i: Industry, key: string, now = Date.now()): Book {
  const id = key + ':' + i.key, hit = books.get(id)
  if (hit && now - hit.book.made < LIFE) { hit.used = now; return hit.book }
  for (const [k, v] of books) if (now - v.used > LIFE) books.delete(k)
  while (books.size >= MOST) books.delete([...books].sort((a, b) => a[1].used - b[1].used)[0][0])
  const book = sampleBook(i, now); books.set(id, { book, used: now }); return book
}
/** For incoming leads: only a sandbox that is already open may receive one. */
export const findBook = (i: Industry, key: string) => books.get(key + ':' + i.key)?.book
export const clearBook = (i: Industry, key: string) => { books.delete(key + ':' + i.key) }
