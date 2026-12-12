/**
 * Spoiler filter: an entry tied to a chapter the reader has not reached yet is a spoiler.
 * Across a series, entries from a later book are spoilers for anyone still on an earlier one.
 */
import type { Book, Entry } from './types'

export function isSpoiler(entry: Pick<Entry, 'chapter'>, book: Book): boolean {
  if (book.finished || entry.chapter === undefined) return false
  return entry.chapter > (book.currentChapter ?? 0)
}

/**
 * The reader's position in a series: the first unfinished book (by series index).
 * Undefined when every book of the series is finished.
 */
export function seriesFrontier(books: Book[], series: string): Book | undefined {
  return books
    .filter((b) => b.series === series && !b.finished)
    .sort((a, b) => (a.seriesIndex ?? Infinity) - (b.seriesIndex ?? Infinity))[0]
}

export function isSeriesSpoiler(entry: Pick<Entry, 'chapter'>, book: Book, books: Book[]): boolean {
  if (isSpoiler(entry, book)) return true
  if (!book.series || book.seriesIndex === undefined) return false
  const frontier = seriesFrontier(books, book.series)
  return frontier?.seriesIndex !== undefined && book.seriesIndex > frontier.seriesIndex
}

export type SpoilerMode = 'hide' | 'blur' | 'show'

export interface VisibleEntry<T extends Entry = Entry> {
  entry: T
  /** True when the card should render blurred, with a reveal button. */
  spoiler: boolean
}

/** Applies the reader's spoiler mode to a list of entries. */
export function applySpoilerMode<T extends Entry>(
  entries: T[],
  booksById: ReadonlyMap<string, Book>,
  mode: SpoilerMode,
): VisibleEntry<T>[] {
  const books = [...booksById.values()]
  const result: VisibleEntry<T>[] = []
  for (const entry of entries) {
    const book = booksById.get(entry.bookId)
    const spoiler = mode !== 'show' && book !== undefined && isSeriesSpoiler(entry, book, books)
    if (spoiler && mode === 'hide') continue
    result.push({ entry, spoiler })
  }
  return result
}
