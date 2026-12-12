import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { applySpoilerMode, type SpoilerMode, type VisibleEntry } from '../lib/spoilers'
import type { Book, EntryType } from '../lib/types'

export interface BookView {
  book: Book
  entries: VisibleEntry[]
  /** Cards per type before the type filter, for the segmented type bar. */
  counts: Record<EntryType, number>
}

/** One book's cards, newest first, filtered by type and the reader's spoiler mode. */
export function useBookEntries(
  bookId: string | undefined,
  type: EntryType | 'all',
  spoilerMode: SpoilerMode,
): BookView | undefined | null {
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

    const filtered = type === 'all' ? entries : entries.filter((e) => e.type === type)
    const booksById = new Map(books.map((b) => [b.id, b]))
    return { book, entries: applySpoilerMode(filtered, booksById, spoilerMode), counts }
  }, [bookId, type, spoilerMode])
}
