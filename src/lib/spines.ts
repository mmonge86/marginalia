/**
 * The look of each spine on the shelf. Books of a series share one cloth so they read
 * as a set; height comes from the title so it never changes between visits, and busier
 * books get slightly thicker spines.
 */
import type { Book } from './types'

/** Earth-tone cloths, each with lettering that keeps at least 4.5:1 contrast. */
export const CLOTHS: readonly { cloth: string; ink: string }[] = [
  { cloth: '#3b4766', ink: '#ffe9be' },
  { cloth: '#b5803a', ink: '#2a1a08' },
  { cloth: '#3a2e2a', ink: '#ffb65e' },
  { cloth: '#7b9e89', ink: '#1d2b22' },
  { cloth: '#d9883f', ink: '#2a1608' },
  { cloth: '#6e4a5c', ink: '#ffe9be' },
  { cloth: '#a8432a', ink: '#fff3e6' },
  { cloth: '#f3e2c0', ink: '#3a2412' },
  { cloth: '#4f6b5a', ink: '#fff3dd' },
  { cloth: '#5b5f6e', ink: '#fff3dd' },
]

export interface SpineStyle {
  cloth: string
  ink: string
  height: number
  width: number
}

export function hashString(text: string): number {
  let h = 7
  for (const ch of text) h = (Math.imul(h, 31) + ch.codePointAt(0)!) >>> 0
  return h
}

export function spineStyle(book: Pick<Book, 'title' | 'series'>, entryCount: number): SpineStyle {
  const colour = CLOTHS[hashString(book.series ?? book.title) % CLOTHS.length]
  const h = hashString(book.title)
  return {
    ...colour,
    height: 158 + (h % 58),
    width: 34 + (h % 8) + Math.min(entryCount, 12),
  }
}
