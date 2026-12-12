/**
 * Every write to the database goes through here. Each change runs in one Dexie
 * transaction, and deletions return a snapshot so the UI can offer Undo.
 */
import { createBackup, type Backup } from '../lib/backup'
import type { DayKey } from '../lib/dates'
import type { ImportPlan } from '../lib/importPlan'
import { newReviewState, review, type Grade } from '../lib/sm2'
import type { Book, Entry, ReviewState } from '../lib/types'
import type { MarginaliaDB } from './db'

export type NewBook = Omit<Book, 'id' | 'addedAt' | 'finished'> & { finished?: boolean }
export type NewEntry = Omit<Entry, 'id' | 'createdAt' | 'source'>

/** What a deletion removed, so `restore` can put it back. */
export interface Snapshot {
  books: Book[]
  entries: Entry[]
  reviews: ReviewState[]
}

export interface Clock {
  now: () => string
  today: () => DayKey
  newId: () => string
}

export function createRepository(db: MarginaliaDB, clock: Clock) {
  const all = [db.books, db.entries, db.reviews]

  async function putSnapshot(snapshot: Snapshot) {
    await db.transaction('rw', all, async () => {
      await db.books.bulkPut(snapshot.books)
      await db.entries.bulkPut(snapshot.entries)
      await db.reviews.bulkPut(snapshot.reviews)
    })
  }

  return {
    async addBook(input: NewBook): Promise<Book> {
      const book: Book = { finished: false, ...input, id: clock.newId(), addedAt: clock.now() }
      await db.books.add(book)
      return book
    },

    async updateBook(id: string, changes: Partial<Omit<Book, 'id'>>): Promise<void> {
      await db.books.update(id, changes)
    },

    async deleteBook(id: string): Promise<Snapshot> {
      return db.transaction('rw', all, async () => {
        const book = await db.books.get(id)
        const entries = await db.entries.where('bookId').equals(id).toArray()
        const entryIds = entries.map((e) => e.id)
        const reviews = (await db.reviews.bulkGet(entryIds)).filter((r) => r !== undefined)
        await db.reviews.bulkDelete(entryIds)
        await db.entries.bulkDelete(entryIds)
        await db.books.delete(id)
        return { books: book ? [book] : [], entries, reviews }
      })
    },

    /** Adds an entry together with its review state, due today. */
    async addEntry(input: NewEntry): Promise<Entry> {
      const entry: Entry = { ...input, id: clock.newId(), source: 'manual', createdAt: clock.now() }
      await db.transaction('rw', db.entries, db.reviews, async () => {
        await db.entries.add(entry)
        await db.reviews.add(newReviewState(entry.id, clock.today()))
      })
      return entry
    },

    async updateEntry(id: string, changes: Partial<Omit<Entry, 'id'>>): Promise<void> {
      await db.entries.update(id, changes)
    },

    async deleteEntry(id: string): Promise<Snapshot> {
      return db.transaction('rw', db.entries, db.reviews, async () => {
        const entry = await db.entries.get(id)
        const review = await db.reviews.get(id)
        await db.reviews.delete(id)
        await db.entries.delete(id)
        return { books: [], entries: entry ? [entry] : [], reviews: review ? [review] : [] }
      })
    },

    /** Undo for any deletion. */
    restore: putSnapshot,

    /** `sourceKey`s of every imported entry, to skip clippings already on the shelf. */
    async importedKeys(): Promise<Set<string>> {
      const keys = await db.entries.orderBy('sourceKey').uniqueKeys()
      return new Set(keys as string[])
    },

    async applyImport(plan: ImportPlan): Promise<void> {
      const today = clock.today()
      await putSnapshot({
        books: plan.books,
        entries: plan.entries,
        reviews: plan.entries.map((e) => newReviewState(e.id, today)),
      })
    },

    /** Undo for an import: removes exactly the books and entries it added. */
    async removeImport(plan: ImportPlan): Promise<void> {
      const entryIds = plan.entries.map((e) => e.id)
      await db.transaction('rw', all, async () => {
        await db.reviews.bulkDelete(entryIds)
        await db.entries.bulkDelete(entryIds)
        await db.books.bulkDelete(plan.books.map((b) => b.id))
      })
    },

    async recordReview(entryId: string, grade: Grade): Promise<ReviewState> {
      const today = clock.today()
      return db.transaction('rw', db.reviews, async () => {
        const current = (await db.reviews.get(entryId)) ?? newReviewState(entryId, today)
        const next = review(current, grade, today)
        await db.reviews.put(next)
        return next
      })
    },

    async exportBackup(): Promise<Backup> {
      return db.transaction('r', all, async () =>
        createBackup(
          {
            books: await db.books.toArray(),
            entries: await db.entries.toArray(),
            reviews: await db.reviews.toArray(),
          },
          clock.now(),
        ),
      )
    },

    /** Merges a backup into the database: items with the same id are replaced. */
    async restoreBackup(backup: Backup): Promise<void> {
      await putSnapshot(backup)
    },
  }
}

export type Repository = ReturnType<typeof createRepository>
