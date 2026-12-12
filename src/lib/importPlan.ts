/**
 * Turns the clippings the reader ticked in the import dialog into new books and entries.
 * Pure: the caller supplies what is already stored, the clock and the id generator.
 */
import type { ClippingWithNote } from './clippings'
import type { Book, Entry } from './types'

export interface ImportContext {
  existingBooks: Book[]
  /** `sourceKey`s already stored, so re-importing the same file adds nothing. */
  existingKeys: ReadonlySet<string>
  now: string
  newId: () => string
}

export interface ImportPlan {
  books: Book[]
  entries: Entry[]
  /** Clippings skipped because they were already imported. */
  duplicates: number
}

export function bookIdentity(title: string, author?: string): string {
  const norm = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, ' ').trim()
  return `${norm(title)}|${norm(author ?? '')}`
}

export function planImport(clippings: ClippingWithNote[], ctx: ImportContext): ImportPlan {
  const booksByIdentity = new Map(
    ctx.existingBooks.map((b) => [bookIdentity(b.title, b.author), b]),
  )
  const seen = new Set(ctx.existingKeys)
  const books: Book[] = []
  const entries: Entry[] = []
  let duplicates = 0

  for (const clipping of clippings) {
    if (seen.has(clipping.key)) {
      duplicates++
      continue
    }
    seen.add(clipping.key)

    const identity = bookIdentity(clipping.title, clipping.author)
    let book = booksByIdentity.get(identity)
    if (!book) {
      book = {
        id: ctx.newId(),
        title: clipping.title,
        author: clipping.author,
        series: clipping.series,
        seriesIndex: clipping.seriesIndex,
        finished: false,
        addedAt: ctx.now,
      }
      booksByIdentity.set(identity, book)
      books.push(book)
    }

    entries.push({
      id: ctx.newId(),
      bookId: book.id,
      // A lone Kindle note is the reader's own thought, closest to a lesson.
      type: clipping.kind === 'note' ? 'lesson' : 'quote',
      text: clipping.text,
      note: clipping.note,
      page: clipping.page,
      location: clipping.location,
      source: 'kindle',
      sourceKey: clipping.key,
      createdAt: clipping.addedAt?.toISOString() ?? ctx.now,
    })
  }

  return { books, entries, duplicates }
}
