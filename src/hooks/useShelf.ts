import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { arrangeShelf, type ShelfGroup } from '../lib/shelf'

export interface Shelf {
  groups: ShelfGroup[]
  /** Entries per book, so busier books get wider spines. */
  entryCounts: ReadonlyMap<string, number>
}

/** The shelf, kept in sync with IndexedDB: any write re-renders it. */
export function useShelf(): Shelf | undefined {
  return useLiveQuery(async () => {
    const [books, entries] = await Promise.all([db.books.toArray(), db.entries.toArray()])
    const entryCounts = new Map<string, number>()
    for (const e of entries) entryCounts.set(e.bookId, (entryCounts.get(e.bookId) ?? 0) + 1)
    return { groups: arrangeShelf(books), entryCounts }
  })
}
