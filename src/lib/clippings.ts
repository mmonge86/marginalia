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

  const { title, author } = parseTitleLine(lines[0].replace(/^﻿/, '').trim())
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
    kind,
    page,
    location,
    addedAt,
    text,
    key: `${title}|${kind}|${anchor}`,
  }
}

/** `Title (Series #1) (Last, First)` → the last parenthesised group is the author. */
export function parseTitleLine(line: string): { title: string; author?: string } {
  const match = line.match(/^(.*)\s*\(([^()]+)\)\s*$/)
  if (!match) return { title: line }
  const title = match[1].trim()
  if (!title) return { title: line }
  return { title, author: normalizeAuthor(match[2].trim()) }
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
  const highlights: ClippingWithNote[] = clippings
    .filter((c) => c.kind === 'highlight')
    .map((c) => ({ ...c }))
  const result: ClippingWithNote[] = [...highlights]

  for (const note of clippings.filter((c) => c.kind === 'note')) {
    const at = note.location?.start
    const target = highlights.find(
      (h) =>
        h.title === note.title &&
        h.location !== undefined &&
        at !== undefined &&
        at >= h.location.start &&
        at <= h.location.end &&
        h.note === undefined,
    )
    if (target) target.note = note.text
    else result.push(note)
  }
  return result
}

/** Group clippings by book, keeping the order books first appear in. */
export function groupByBook<T extends Clipping>(
  clippings: T[],
): { title: string; author?: string; clippings: T[] }[] {
  const groups = new Map<string, { title: string; author?: string; clippings: T[] }>()
  for (const clipping of clippings) {
    const id = `${clipping.title}|${clipping.author ?? ''}`
    let group = groups.get(id)
    if (!group) {
      group = { title: clipping.title, author: clipping.author, clippings: [] }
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
