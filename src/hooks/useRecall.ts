import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { countIntroduced, dailyQueue, DEFAULT_NEW_PER_DAY } from '../lib/sm2'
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

/** Today's Daily Recall queue. It shrinks live as each card is graded. */
export function useRecall(newPerDay = DEFAULT_NEW_PER_DAY): RecallSession | undefined {
  const today = useToday()
  return useLiveQuery(async () => {
    const states = await db.reviews.toArray()
    const queue = dailyQueue(states, today, newPerDay, countIntroduced(states, today))
    const entries = await db.entries.bulkGet(queue.map((s) => s.entryId))
    const books = new Map((await db.books.toArray()).map((b) => [b.id, b]))

    const cards: RecallCard[] = []
    queue.forEach((state, i) => {
      const entry = entries[i]
      const book = entry && books.get(entry.bookId)
      if (entry && book) cards.push({ state, entry, book })
    })
    const doneToday = states.filter((s) => s.lastReviewed === today).length
    return { cards, doneToday }
  }, [today, newPerDay])
}
