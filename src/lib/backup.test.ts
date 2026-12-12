import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, createBackup, parseBackup } from './backup'
import type { Book, Entry, ReviewState } from './types'

const book: Book = { id: 'b1', title: 'Dune', finished: false, addedAt: '2026-12-01' }
const entry: Entry = {
  id: 'e1',
  bookId: 'b1',
  type: 'quote',
  text: 'Fear is the mind-killer.',
  speaker: 'Paul',
  source: 'manual',
  createdAt: '2026-12-01',
}
const review: ReviewState = {
  entryId: 'e1',
  ease: 2.5,
  interval: 1,
  repetitions: 1,
  due: '2026-12-13',
}
const backup = createBackup(
  { books: [book], entries: [entry], reviews: [review] },
  '2026-12-12T10:00:00Z',
)

describe('backup', () => {
  it('round-trips through JSON', () => {
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup)
  })

  it('names the file after the export day', () => {
    expect(backupFileName(backup.exportedAt)).toBe('marginalia-backup-2026-12-12.json')
  })

  it.each([
    ['not json', 'The file is not valid JSON.'],
    ['{"app":"other"}', 'This is not a Marginalia backup.'],
    ['{"app":"marginalia","version":99}', 'This backup comes from a newer version of Marginalia.'],
    ['{"app":"marginalia","version":1,"books":[]}', 'The backup has no "entries" list.'],
  ])('rejects %s', (text, message) => {
    expect(() => parseBackup(text)).toThrow(new BackupError(message))
  })

  it('points at the first invalid item', () => {
    const broken = { ...backup, entries: [entry, { ...entry, type: 'poem' }] }
    expect(() => parseBackup(JSON.stringify(broken))).toThrow('Item 2 of "entries" is not valid.')
  })

  it('rejects entries whose book is missing', () => {
    const orphan = { ...backup, books: [] }
    expect(() => parseBackup(JSON.stringify(orphan))).toThrow('points to a missing book')
  })
})
