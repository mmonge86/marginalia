/** Order of the spines on the shelf: series together and in reading order, then standalones. */
import type { Book } from './types'

export interface ShelfGroup {
  /** Series name, or undefined for the standalone books. */
  series?: string
  books: Book[]
}

export function arrangeShelf(books: Book[]): ShelfGroup[] {
  const bySeries = new Map<string, Book[]>()
  const standalone: Book[] = []
  for (const book of books) {
    if (!book.series) {
      standalone.push(book)
      continue
    }
    const list = bySeries.get(book.series) ?? []
    list.push(book)
    bySeries.set(book.series, list)
  }

  const byTitle = (a: Book, b: Book) => a.title.localeCompare(b.title)
  const groups: ShelfGroup[] = [...bySeries.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([series, list]) => ({
      series,
      books: list.sort(
        (a, b) => (a.seriesIndex ?? Infinity) - (b.seriesIndex ?? Infinity) || byTitle(a, b),
      ),
    }))
  if (standalone.length) groups.push({ books: standalone.sort(byTitle) })
  return groups
}
