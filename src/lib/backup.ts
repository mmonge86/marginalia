/**
 * JSON backup: everything lives in the browser's IndexedDB, which the browser may clear,
 * so the reader can export a file and restore it later or on another device.
 */
import type { Book, Entry, EntryType, ReviewState } from './types'

export const BACKUP_VERSION = 1

export interface Backup {
  app: 'marginalia'
  version: number
  exportedAt: string
  books: Book[]
  entries: Entry[]
  reviews: ReviewState[]
}

export class BackupError extends Error {
  override name = 'BackupError'
}

export function createBackup(
  data: Pick<Backup, 'books' | 'entries' | 'reviews'>,
  exportedAt: string,
): Backup {
  return { app: 'marginalia', version: BACKUP_VERSION, exportedAt, ...data }
}

export function backupFileName(exportedAt: string): string {
  return `marginalia-backup-${exportedAt.slice(0, 10)}.json`
}

const ENTRY_TYPES: readonly EntryType[] = ['quote', 'lesson', 'lore', 'character', 'moment']

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const optional = (v: unknown, check: (v: unknown) => boolean) => v === undefined || check(v)
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function isBook(v: unknown): v is Book {
  return (
    isObject(v) &&
    isString(v.id) &&
    isString(v.title) &&
    typeof v.finished === 'boolean' &&
    isString(v.addedAt) &&
    optional(v.author, isString) &&
    optional(v.series, isString) &&
    optional(v.seriesIndex, isNumber) &&
    optional(v.currentChapter, isNumber)
  )
}

function isEntry(v: unknown): v is Entry {
  return (
    isObject(v) &&
    isString(v.id) &&
    isString(v.bookId) &&
    ENTRY_TYPES.includes(v.type as EntryType) &&
    isString(v.text) &&
    optional(v.title, isString) &&
    (v.source === 'manual' || v.source === 'kindle') &&
    isString(v.createdAt) &&
    optional(v.chapter, isNumber) &&
    optional(v.page, isNumber)
  )
}

function isReview(v: unknown): v is ReviewState {
  return (
    isObject(v) &&
    isString(v.entryId) &&
    isNumber(v.ease) &&
    isNumber(v.interval) &&
    isNumber(v.repetitions) &&
    isString(v.due)
  )
}

function checkList<T>(data: Json, key: string, guard: (v: unknown) => v is T): T[] {
  const list = data[key]
  if (!Array.isArray(list)) throw new BackupError(`The backup has no "${key}" list.`)
  const bad = list.findIndex((item) => !guard(item))
  if (bad !== -1) throw new BackupError(`Item ${bad + 1} of "${key}" is not valid.`)
  return list as T[]
}

/** Reads a backup file, throwing a `BackupError` with a readable message when it is not one. */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError('The file is not valid JSON.')
  }
  if (!isObject(data) || data.app !== 'marginalia') {
    throw new BackupError('This is not a Marginalia backup.')
  }
  if (!isNumber(data.version) || data.version > BACKUP_VERSION) {
    throw new BackupError('This backup comes from a newer version of Marginalia.')
  }

  const books = checkList(data, 'books', isBook)
  const entries = checkList(data, 'entries', isEntry)
  const reviews = checkList(data, 'reviews', isReview)

  const bookIds = new Set(books.map((b) => b.id))
  const orphan = entries.find((e) => !bookIds.has(e.bookId))
  if (orphan) throw new BackupError(`Entry "${orphan.id}" points to a missing book.`)

  return {
    app: 'marginalia',
    version: data.version,
    exportedAt: isString(data.exportedAt) ? data.exportedAt : '',
    books,
    entries,
    reviews,
  }
}
