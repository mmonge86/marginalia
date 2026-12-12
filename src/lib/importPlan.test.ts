import { describe, expect, it } from 'vitest'
import { attachNotes, parseClippings } from './clippings'
import { bookIdentity, planImport } from './importPlan'
import type { Book } from './types'

const FILE = [
  'The Way of Kings (The Stormlight Archive, Book 1) (Brandon Sanderson)',
  '- Your Highlight on Location 10-12 | Added on Sunday, March 3, 2024 10:15:32 PM',
  '',
  'Life before death.',
  '==========',
  'The Way of Kings (The Stormlight Archive, Book 1) (Brandon Sanderson)',
  '- Your Note on Location 400 | Added on Sunday, March 3, 2024 10:20:00 PM',
  '',
  'Kaladin reminds me of Achilles.',
  '==========',
  'Piranesi (Susanna Clarke)',
  '- Your Highlight on Location 50 | Added on Sunday, March 3, 2024 11:00:00 PM',
  '',
  'The Beauty of the House is immeasurable.',
  '==========',
].join('\n')

const clippings = attachNotes(parseClippings(FILE).clippings)

function ctx(existingBooks: Book[] = [], existingKeys: string[] = []) {
  let n = 0
  return {
    existingBooks,
    existingKeys: new Set(existingKeys),
    now: '2026-12-12T10:00:00.000Z',
    newId: () => `id${++n}`,
  }
}

describe('planImport', () => {
  it('creates one book per title with its series and one entry per clipping', () => {
    const plan = planImport(clippings, ctx())
    expect(plan.books.map((b) => [b.title, b.series, b.seriesIndex])).toEqual([
      ['The Way of Kings', 'The Stormlight Archive', 1],
      ['Piranesi', undefined, undefined],
    ])
    expect(plan.entries).toHaveLength(3)
    expect(plan.entries[0]).toMatchObject({ type: 'quote', source: 'kindle', bookId: 'id1' })
    expect(plan.entries[0].chapter).toBeUndefined()
  })

  it('turns a lone note into a lesson', () => {
    expect(planImport(clippings, ctx()).entries[1].type).toBe('lesson')
  })

  it('uses the Kindle date as the creation date', () => {
    expect(planImport(clippings, ctx()).entries[0].createdAt).toMatch(/^2024-03-0/)
  })

  it('adds entries to a book already on the shelf, ignoring case and spacing', () => {
    const existing: Book = {
      id: 'piranesi',
      title: 'piranesi',
      author: 'Susanna  Clarke',
      finished: true,
      addedAt: '2026-01-01',
    }
    const plan = planImport(clippings, ctx([existing]))
    expect(plan.books.map((b) => b.title)).toEqual(['The Way of Kings'])
    expect(plan.entries[2].bookId).toBe('piranesi')
  })

  it('skips clippings that were already imported', () => {
    const plan = planImport(clippings, ctx([], [clippings[0].key]))
    expect(plan.duplicates).toBe(1)
    expect(plan.entries).toHaveLength(2)
  })

  it('builds identities that ignore case and spacing', () => {
    expect(bookIdentity(' Dune ', 'Frank  Herbert')).toBe(bookIdentity('dune', 'frank herbert'))
  })
})
