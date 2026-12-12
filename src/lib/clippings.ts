/**
 * Parser for the Kindle `My Clippings.txt` file.
 *
 * Each clipping is a block separated by a line of `=`:
 *
 *   The Way of Kings (Brandon Sanderson)
 *   - Your Highlight on page 12 | Location 180-182 | Added on Sunday, March 3, 2024 10:15:32 PM
 *
 *   Life before death.
 *   ==========
 */

export type ClippingKind = 'highlight' | 'note' | 'bookmark'

export interface Clipping {
  title: string
  author?: string
  /** Series parsed from the title, e.g. `(The Stormlight Archive, Book 1)`. */
  series?: string
  seriesIndex?: number
  kind: ClippingKind
  page?: number
  location?: { start: number; end: number }
  addedAt?: Date
  text: string
  /** Stable identity, used to skip clippings that were already imported. */
  key: string
}

export interface ClippingWithNote extends Clipping {
  /** The reader's note attached to this highlight, if any. */
  note?: string
}

export interface ParseResult {
  clippings: Clipping[]
  /** Blocks that could not be read (malformed or empty). */
  skipped: number
}

const SEPARATOR = /^={5,}\s*$/m

const KIND_WORDS: [ClippingKind, RegExp][] = [
  ['highlight', /highlight|subrayado|surlignement|markierung|evidenziazione|destaque/i],
  ['note', /\bnot[ae]\b|notiz/i],
  ['bookmark', /bookmark|marcador|signet|lesezeichen|segnalibro/i],
]

export function parseClippings(raw: string): ParseResult {
  const blocks = raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(SEPARATOR)
  const clippings: Clipping[] = []
  let skipped = 0

  for (const block of blocks) {
    if (block.trim() === '') continue
    const clipping = parseBlock(block)
    if (clipping) clippings.push(clipping)
    else skipped++
  }

  return { clippings: dedupe(clippings), skipped }
}

function parseBlock(block: string): Clipping | null {
  const lines = block.split('\n')
  while (lines.length && lines[0].trim() === '') lines.shift()
  if (lines.length < 2) return null

  const { title, author, series, seriesIndex } = parseTitleLine(lines[0].replace(/^﻿/, '').trim())
  const meta = lines[1].trim()
  if (!title || !meta.startsWith('-')) return null

  const kind = parseKind(meta)
  if (!kind) return null

  const text = lines.slice(2).join('\n').trim()
  if (kind !== 'bookmark' && text === '') return null

  const page = matchNumber(meta, /(?:page|página|pagina|seite)\s+(\d+)/i)
  const location = parseLocation(meta)
  const addedAt = parseAddedAt(meta)
  const anchor = location ? `L${location.start}` : page !== undefined ? `P${page}` : hash(text)

  return {
    title,
    author,
    series,
    seriesIndex,
    kind,
    page,
    location,
    addedAt,
    text,
    key: `${title}|${kind}|${anchor}`,
  }
}

export interface TitleParts {
  title: string
  author?: string
  series?: string
  seriesIndex?: number
}

/** `Title (Series, Book 1) (Last, First)`: the last parenthesised group is the author. */
export function parseTitleLine(line: string): TitleParts {
  const match = line.match(/^(.*)\s*\(([^()]+)\)\s*$/)
  if (!match || !match[1].trim()) return { title: line }
  return { ...parseSeries(match[1].trim()), author: normalizeAuthor(match[2].trim()) }
}

const SERIES_PATTERN =
  /^(.*\S)\s*\(([^()]+?),?\s+(?:#|book\s+|bk\.?\s*|vol\.?\s*|volume\s+|libro\s+|tomo\s+)(\d+)\)$/i

/** `The Way of Kings (The Stormlight Archive, Book 1)` → title, series and its index. */
export function parseSeries(title: string): Omit<TitleParts, 'author'> {
  const match = title.match(SERIES_PATTERN)
  if (!match) return { title }
  return { title: match[1].trim(), series: match[2].trim(), seriesIndex: Number(match[3]) }
}

function normalizeAuthor(author: string): string {
  const parts = author.split(',')
  if (parts.length !== 2) return author
  return `${parts[1].trim()} ${parts[0].trim()}`
}

function parseKind(meta: string): ClippingKind | undefined {
  return KIND_WORDS.find(([, pattern]) => pattern.test(meta))?.[0]
}

function parseLocation(meta: string): Clipping['location'] {
  const match = meta.match(
    /(?:location|loc\.|posición|posicion|emplacement|position|posizione)\s+(\d+)(?:-(\d+))?/i,
  )
  if (!match) return undefined
  const start = Number(match[1])
  return { start, end: match[2] ? expandRangeEnd(start, match[2]) : start }
}

/** Old Kindles abbreviate ranges: `1406-07` means 1406–1407. */
function expandRangeEnd(start: number, end: string): number {
  const full = String(start)
  if (end.length >= full.length) return Number(end)
  return Number(full.slice(0, full.length - end.length) + end)
}

function parseAddedAt(meta: string): Date | undefined {
  const match = meta.match(/Added on (?:\w+, )?(.+)$/i)
  if (!match) return undefined
  const date = new Date(match[1])
  return Number.isNaN(date.getTime()) ? undefined : date
}

function matchNumber(text: string, pattern: RegExp): number | undefined {
  const match = text.match(pattern)
  return match ? Number(match[1]) : undefined
}

/**
 * Kindle never edits a clipping in place: changing a highlight appends a new one.
 * Keep the last version of each key, in the order the keys first appeared.
 */
function dedupe(clippings: Clipping[]): Clipping[] {
  const byKey = new Map<string, Clipping>()
  for (const clipping of clippings) byKey.set(clipping.key, clipping)
  return [...byKey.values()]
}

/**
 * Kindle stores a note as its own clipping at the highlight's end location.
 * Fold each note into that highlight; notes with no highlight stay on their own.
 * Bookmarks carry no text and are dropped.
 */
export function attachNotes(clippings: Clipping[]): ClippingWithNote[] {
  const copies = new Map<Clipping, ClippingWithNote>(
    clippings.filter((c) => c.kind === 'highlight').map((c) => [c, { ...c }]),
  )
  const highlights = [...copies.values()]
  const result: ClippingWithNote[] = []

  for (const clipping of clippings) {
    if (clipping.kind === 'highlight') result.push(copies.get(clipping)!)
    if (clipping.kind !== 'note') continue
    const at = clipping.location?.start
    const target = highlights.find(
      (h) =>
        h.title === clipping.title &&
        h.location !== undefined &&
        at !== undefined &&
        at >= h.location.start &&
        at <= h.location.end &&
        h.note === undefined,
    )
    if (target) target.note = clipping.text
    else result.push(clipping)
  }
  return result
}

/** Group clippings by book, keeping the order books first appear in. */
export interface ClippingGroup<T extends Clipping> extends TitleParts {
  clippings: T[]
}

export function groupByBook<T extends Clipping>(clippings: T[]): ClippingGroup<T>[] {
  const groups = new Map<string, ClippingGroup<T>>()
  for (const clipping of clippings) {
    const id = `${clipping.title}|${clipping.author ?? ''}`
    let group = groups.get(id)
    if (!group) {
      const { title, author, series, seriesIndex } = clipping
      group = { title, author, series, seriesIndex, clippings: [] }
      groups.set(id, group)
    }
    group.clippings.push(clipping)
  }
  return [...groups.values()]
}

function hash(text: string): string {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0
  return `H${(h >>> 0).toString(36)}`
}
