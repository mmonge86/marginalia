import { describe, expect, it } from 'vitest'
import { countLabel } from './entryTypes'
import { initials, inDays, plural } from './format'
import { recallPrompt } from './recall'
import { buildSampleLibrary } from './sample'
import { normalize, searchLibrary } from './search'
import { CLOTHS, spineStyle } from './spines'
import { applySpoilerMode } from './spoilers'
import type { Book, Entry } from './types'

const book: Book = {
  id: 'b',
  title: 'Dracula',
  author: 'Bram Stoker',
  finished: false,
  addedAt: '',
}
const entry = (extra: Partial<Entry>): Entry => ({
  id: 'e',
  bookId: 'b',
  type: 'quote',
  text: 'Listen to them.',
  source: 'manual',
  createdAt: '',
  ...extra,
})

describe('format', () => {
  it.each([
    [1, 'tomorrow'],
    [6, 'in 6 days'],
    [35, 'in a month'],
    [100, 'in 3 months'],
    [800, 'in 2 years'],
  ])('inDays(%i) is %s', (days, label) => expect(inDays(days)).toBe(label))

  it('pluralises and builds initials', () => {
    expect(plural(1, 'entry', 'entries')).toBe('1 entry')
    expect(plural(3, 'book')).toBe('3 books')
    expect(initials('Waxillium “Wax” Ladrian')).toBe('WL')
    expect(initials('the creature')).toBe('c')
    expect(initials('The Cheshire Cat')).toBe('CC')
    expect(countLabel('moment', 2)).toBe('2 key moments')
  })
})

describe('spineStyle', () => {
  it('gives books of one series the same cloth and stable sizes', () => {
    const a = spineStyle({ title: 'Mistborn', series: 'Mistborn' }, 0)
    const b = spineStyle({ title: 'The Well of Ascension', series: 'Mistborn' }, 0)
    expect(a.cloth).toBe(b.cloth)
    expect(spineStyle({ title: 'Mistborn', series: 'Mistborn' }, 0)).toEqual(a)
    expect(CLOTHS.map((c) => c.cloth)).toContain(a.cloth)
  })

  it('thickens busier books up to a limit', () => {
    const thin = spineStyle({ title: 'Dune' }, 0).width
    expect(spineStyle({ title: 'Dune' }, 5).width).toBe(thin + 5)
    expect(spineStyle({ title: 'Dune' }, 99).width).toBe(thin + 12)
  })
})

describe('recallPrompt', () => {
  it('asks who said a quote with a speaker', () => {
    const p = recallPrompt(entry({ speaker: 'Count Dracula' }), book)
    expect(p.ask).toBe('Who said this?')
    expect(p.back.heading).toBe('Count Dracula')
  })

  it('asks for the book when a quote has no speaker', () => {
    expect(recallPrompt(entry({}), book).back.heading).toBe('Dracula')
  })

  it('shows the heading of other kinds and hides the text until flipped', () => {
    const p = recallPrompt(
      entry({ type: 'character', title: 'Jonathan Harker', text: 'A solicitor.' }),
      book,
    )
    expect(p).toMatchObject({ ask: 'Who is this?', front: { heading: 'Jonathan Harker' } })
    expect(p.front).not.toHaveProperty('text')
  })

  it('falls back to the book for an imported note without heading', () => {
    expect(recallPrompt(entry({ type: 'lesson' }), book).front.heading).toBe('A note from Dracula')
  })
})

describe('searchLibrary', () => {
  const entries = [
    entry({ text: 'Curiouser and curiouser!', speaker: 'Alice' }),
    entry({ id: 'x', type: 'lore', title: 'Neverland', text: 'An island' }),
  ]

  it('ignores case and accents and needs every word', () => {
    expect(normalize('Ráscolnikov')).toBe('rascolnikov')
    expect(searchLibrary('ALICE curious', [book], entries).entries).toHaveLength(1)
    expect(searchLibrary('stoker', [book], entries).books).toEqual([book])
  })

  it('suggests a few books for an empty query', () => {
    expect(searchLibrary('  ', [book], entries)).toEqual({ books: [book], entries: [] })
  })
})

describe('buildSampleLibrary', () => {
  let n = 0
  const plan = buildSampleLibrary('2026-12-12T10:00:00.000Z', () => `s${++n}`)

  it('links every entry to one of its books', () => {
    const ids = new Set(plan.books.map((b) => b.id))
    expect(plan.entries.every((e) => ids.has(e.bookId))).toBe(true)
    expect(plan.books.length).toBeGreaterThanOrEqual(6)
  })

  it('dates entries newest first in the order they are written', () => {
    const [a, b] = plan.entries
    expect(a.createdAt > b.createdAt).toBe(true)
  })

  it('leaves some entries ahead of the reader so spoilers show', () => {
    const books = new Map(plan.books.map((b) => [b.id, b]))
    const marked = applySpoilerMode(plan.entries, books, 'blur')
    expect(marked.some((v) => v.spoiler)).toBe(true)
    expect(marked.some((v) => !v.spoiler)).toBe(true)
  })
})
