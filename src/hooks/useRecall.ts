import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { countIntroduced, dailyQueue, DEFAULT_NEW_PER_DAY } from '../lib/sm2'
import { isSeriesSpoiler } from '../lib/spoilers'
import type { Book, Entry, ReviewState } from '../lib/types'
import { useToday } from './useToday'

export interface RecallCard {
  state: ReviewState
  entry: Entry
  book: Book
}

export interface RecallSession {
  cards: RecallCard[]
  /** Cards finished today, for the progress ring. */
  doneToday: number
}

/**
 * Today's Daily Recall queue. It shrinks live as each card is graded. Entries ahead of
 * the reader wait in the queue until they reach that chapter (or that book).
 */
export function useRecall(newPerDay = DEFAULT_NEW_PER_DAY): RecallSession | undefined {
  const today = useToday()
  return useLiveQuery(async () => {
    const [states, entries, books] = await Promise.all([
      db.reviews.toArray(),
      db.entries.toArray(),
      db.books.toArray(),
    ])
    const entriesById = new Map(entries.map((e) => [e.id, e]))
    const booksById = new Map(books.map((b) => [b.id, b]))

    const cards: RecallCard[] = []
    const reviewable = states.filter((state) => {
      const entry = entriesById.get(state.entryId)
      const book = entry && booksById.get(entry.bookId)
      return entry && book && !isSeriesSpoiler(entry, book, books)
    })
    for (const state of dailyQueue(reviewable, today, newPerDay, countIntroduced(states, today))) {
      const entry = entriesById.get(state.entryId)!
      cards.push({ state, entry, book: booksById.get(entry.bookId)! })
    }
    const doneToday = states.filter((s) => s.lastReviewed === today).length
    return { cards, doneToday }
  }, [today, newPerDay])
}
