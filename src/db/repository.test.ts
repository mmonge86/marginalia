import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { attachNotes, parseClippings } from '../lib/clippings'
import { planImport } from '../lib/importPlan'
import { MarginaliaDB } from './db'
import { createRepository, type Repository } from './repository'

let db: MarginaliaDB
let repo: Repository
let day = '2026-12-12'
let n = 0

beforeEach(() => {
  db = new MarginaliaDB(`test-${++n}`)
  day = '2026-12-12'
  let id = 0
  repo = createRepository(db, {
    now: () => `${day}T10:00:00.000Z`,
    today: () => day,
    newId: () => `id${++id}`,
  })
})

afterEach(async () => {
  await db.delete()
})

describe('books and entries', () => {
  it('adds an entry with a review state due today', async () => {
    const book = await repo.addBook({ title: 'Dune', author: 'Frank Herbert' })
    const entry = await repo.addEntry({
      bookId: book.id,
      type: 'quote',
      text: 'Fear is the mind-killer.',
    })
    expect(book.finished).toBe(false)
    expect(await db.reviews.get(entry.id)).toMatchObject({ due: day, repetitions: 0 })
  })

  it('deletes an entry and restores it on Undo', async () => {
    const book = await repo.addBook({ title: 'Dune' })
    const entry = await repo.addEntry({ bookId: book.id, type: 'lore', text: 'Arrakis' })
    const snapshot = await repo.deleteEntry(entry.id)
    expect(await db.entries.count()).toBe(0)
    expect(await db.reviews.count()).toBe(0)
    await repo.restore(snapshot)
    expect(await db.entries.get(entry.id)).toEqual(entry)
    expect(await db.reviews.count()).toBe(1)
  })

  it('deletes a book with its entries and reviews', async () => {
    const book = await repo.addBook({ title: 'Dune' })
    await repo.addEntry({ bookId: book.id, type: 'lore', text: 'Arrakis' })
    await repo.addEntry({ bookId: book.id, type: 'character', text: 'Chani' })
    const snapshot = await repo.deleteBook(book.id)
    expect(snapshot.entries).toHaveLength(2)
    expect([await db.books.count(), await db.entries.count(), await db.reviews.count()]).toEqual([
      0, 0, 0,
    ])
  })
})

describe('Kindle import', () => {
  const FILE = [
    'Mistborn (Mistborn #1) (Brandon Sanderson)',
    '- Your Highlight on Location 10-12 | Added on Sunday, March 3, 2024 10:15:32 PM',
    '',
    'There is always another secret.',
    '==========',
  ].join('\n')

  it('stores the plan and skips it the second time', async () => {
    const clippings = attachNotes(parseClippings(FILE).clippings)
    const plan = (existingKeys: Set<string>) =>
      planImport(clippings, { existingBooks: [], existingKeys, now: day, newId: () => 'x' })

    await repo.applyImport(plan(await repo.importedKeys()))
    expect(await db.books.toArray()).toMatchObject([{ title: 'Mistborn', series: 'Mistborn' }])
    expect(await db.reviews.count()).toBe(1)

    const again = plan(await repo.importedKeys())
    expect(again).toMatchObject({ entries: [], duplicates: 1 })
  })

  it('undoes an import without touching what was there before', async () => {
    const book = await repo.addBook({ title: 'Dune' })
    await repo.addEntry({ bookId: book.id, type: 'quote', text: 'x' })
    let id = 0
    const plan = planImport(attachNotes(parseClippings(FILE).clippings), {
      existingBooks: [book],
      existingKeys: new Set(),
      now: day,
      newId: () => `p${++id}`,
    })
    await repo.applyImport(plan)
    await repo.removeImport(plan)
    expect([await db.books.count(), await db.entries.count(), await db.reviews.count()]).toEqual([
      1, 1, 1,
    ])
  })
})

describe('reviews', () => {
  it('schedules the next review and records the day it was introduced', async () => {
    const book = await repo.addBook({ title: 'Dune' })
    const entry = await repo.addEntry({ bookId: book.id, type: 'quote', text: 'x' })
    const state = await repo.recordReview(entry.id, 3)
    expect(state).toMatchObject({ interval: 1, due: '2026-12-13', introduced: day })
    expect(await db.reviews.get(entry.id)).toEqual(state)
  })
})

describe('backup', () => {
  it('exports everything and restores it into an empty database', async () => {
    const book = await repo.addBook({ title: 'Dune' })
    await repo.addEntry({ bookId: book.id, type: 'quote', text: 'x' })
    const backup = await repo.exportBackup()
    expect(backup).toMatchObject({ app: 'marginalia', version: 1 })

    await repo.deleteBook(book.id)
    await repo.restoreBackup(backup)
    expect([await db.books.count(), await db.entries.count(), await db.reviews.count()]).toEqual([
      1, 1, 1,
    ])
  })
})
