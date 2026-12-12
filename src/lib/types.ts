/** The kinds of card a reader can keep about a book. */
export type EntryType = 'quote' | 'lesson' | 'lore' | 'character' | 'moment'

export interface Book {
  id: string
  title: string
  author?: string
  series?: string
  /** Position inside the series (1-based), used to order spines on the shelf. */
  seriesIndex?: number
  /** Last chapter the reader has finished; entries past it count as spoilers. */
  currentChapter?: number
  finished: boolean
  addedAt: string
}

export interface Entry {
  id: string
  bookId: string
  type: EntryType
  /** Heading for lore, characters, lessons and moments ("Allomancy", "Vin"). */
  title?: string
  text: string
  note?: string
  /** Who said it, for quotes; drives the "who said this?" recall prompt. */
  speaker?: string
  /** Chapter the entry belongs to, for the spoiler filter. */
  chapter?: number
  page?: number
  location?: { start: number; end: number }
  source: 'manual' | 'kindle'
  /** Stable key of the imported clipping, so re-importing the same file adds nothing. */
  sourceKey?: string
  createdAt: string
}

/** Spaced-repetition state of one entry (SM-2). */
export interface ReviewState {
  entryId: string
  ease: number
  /** Days until the next review. */
  interval: number
  repetitions: number
  /** Local calendar day (YYYY-MM-DD) the entry is due. */
  due: string
  lastReviewed?: string
  /** Day of the first review, to cap how many new cards Daily Recall shows per day. */
  introduced?: string
}
