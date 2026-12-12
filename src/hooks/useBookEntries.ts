import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { applySpoilerMode, type VisibleEntry } from '../lib/spoilers'
import type { Book, EntryType } from '../lib/types'

export interface BookView {
  book: Book
  /** Newest first; `spoiler` marks entries ahead of the reader. */
  entries: VisibleEntry[]
  counts: Record<EntryType, number>
}

/** One book with its cards, kept in sync with IndexedDB. `null` when the book does not exist. */
export function useBookEntries(bookId: string | undefined): BookView | undefined | null {
  return useLiveQuery(async () => {
    if (!bookId) return null
    const [book, books, entries] = await Promise.all([
      db.books.get(bookId),
      db.books.toArray(),
      db.entries.where('bookId').equals(bookId).reverse().sortBy('createdAt'),
    ])
    if (!book) return null

    const counts: Record<EntryType, number> = {
      quote: 0,
      lesson: 0,
      lore: 0,
      character: 0,
      moment: 0,
    }
    for (const e of entries) counts[e.type]++
    const booksById = new Map(books.map((b) => [b.id, b]))
    return { book, entries: applySpoilerMode(entries, booksById, 'blur'), counts }
  }, [bookId])
}
