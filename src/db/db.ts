/**
 * The IndexedDB database, through Dexie. Only the indexed fields are declared in the
 * schema; Dexie stores the rest of each object as is.
 */
import Dexie, { type EntityTable } from 'dexie'
import type { Book, Entry, ReviewState } from '../lib/types'

export class MarginaliaDB extends Dexie {
  books!: EntityTable<Book, 'id'>
  entries!: EntityTable<Entry, 'id'>
  reviews!: EntityTable<ReviewState, 'entryId'>

  constructor(name = 'marginalia') {
    super(name)
    this.version(1).stores({
      books: 'id, series, title',
      entries: 'id, bookId, type, sourceKey, createdAt',
      reviews: 'entryId, due',
    })
  }
}

export const db = new MarginaliaDB()
