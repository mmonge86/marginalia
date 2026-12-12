import { describe, expect, it } from 'vitest'
import { applySpoilerMode, isSeriesSpoiler, isSpoiler, seriesFrontier } from './spoilers'
import type { Book, Entry } from './types'

function book(id: string, extra: Partial<Book> = {}): Book {
  return { id, title: id, finished: false, addedAt: '2026-12-01', ...extra }
}

function entry(id: string, bookId: string, chapter?: number): Entry {
  return {
    id,
    bookId,
    chapter,
    type: 'moment',
    text: id,
    source: 'manual',
    createdAt: '2026-12-01',
  }
}

const wok = book('wok', { series: 'Stormlight', seriesIndex: 1, currentChapter: 30 })
const wor = book('wor', { series: 'Stormlight', seriesIndex: 2 })
const notw = book('notw', { finished: true })
const books = new Map([wok, wor, notw].map((b) => [b.id, b]))

describe('isSpoiler', () => {
  it('flags chapters past the reader and allows the current one', () => {
    expect(isSpoiler(entry('a', 'wok', 31), wok)).toBe(true)
    expect(isSpoiler(entry('b', 'wok', 30), wok)).toBe(false)
  })

  it('never flags entries without a chapter or from finished books', () => {
    expect(isSpoiler(entry('c', 'wok'), wok)).toBe(false)
    expect(isSpoiler(entry('d', 'notw', 99), notw)).toBe(false)
  })

  it('treats any chapter as a spoiler before the reader starts', () => {
    expect(isSpoiler(entry('e', 'wor', 1), wor)).toBe(true)
  })
})

describe('series spoilers', () => {
  it('finds the first unfinished book of a series', () => {
    expect(seriesFrontier([...books.values()], 'Stormlight')?.id).toBe('wok')
  })

  it('flags every entry of a later book in the series, even without a chapter', () => {
    expect(isSeriesSpoiler(entry('f', 'wor'), wor, [...books.values()])).toBe(true)
  })

  it('stops flagging once the earlier book is finished', () => {
    const done = [{ ...wok, finished: true }, wor]
    expect(isSeriesSpoiler(entry('g', 'wor'), wor, done)).toBe(false)
  })
})

describe('applySpoilerMode', () => {
  const entries = [entry('safe', 'wok', 5), entry('ahead', 'wok', 40), entry('next', 'wor')]

  it('hides spoilers', () => {
    expect(applySpoilerMode(entries, books, 'hide').map((v) => v.entry.id)).toEqual(['safe'])
  })

  it('marks spoilers to blur', () => {
    expect(applySpoilerMode(entries, books, 'blur').map((v) => v.spoiler)).toEqual([
      false,
      true,
      true,
    ])
  })

  it('shows everything plainly', () => {
    expect(applySpoilerMode(entries, books, 'show').every((v) => !v.spoiler)).toBe(true)
  })
})
