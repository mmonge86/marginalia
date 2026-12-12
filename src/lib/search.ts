/** Search for the ⌘K palette: case and accent insensitive, books first. */
import type { Book, Entry } from './types'

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()
}

export interface SearchResult {
  books: Book[]
  entries: Entry[]
}

export function searchLibrary(
  query: string,
  books: Book[],
  entries: Entry[],
  limits = { books: 5, entries: 8 },
): SearchResult {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return { books: books.slice(0, 4), entries: [] }

  const matches = (fields: (string | undefined)[]) => {
    const haystack = normalize(fields.filter(Boolean).join(' '))
    return terms.every((t) => haystack.includes(t))
  }
  return {
    books: books.filter((b) => matches([b.title, b.author, b.series])).slice(0, limits.books),
    entries: entries
      .filter((e) => matches([e.title, e.text, e.speaker, e.note]))
      .slice(0, limits.entries),
  }
}
