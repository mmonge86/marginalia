import { describe, expect, it } from 'vitest'
import { arrangeShelf } from './shelf'
import type { Book } from './types'

const b = (title: string, series?: string, seriesIndex?: number): Book => ({
  id: title,
  title,
  series,
  seriesIndex,
  finished: false,
  addedAt: '2026-12-01',
})

describe('arrangeShelf', () => {
  it('groups series in reading order and puts standalones last', () => {
    const groups = arrangeShelf([
      b('Piranesi'),
      b('Words of Radiance', 'Stormlight', 2),
      b('Mistborn', 'Mistborn', 1),
      b('The Way of Kings', 'Stormlight', 1),
      b('Elantris'),
    ])
    expect(groups.map((g) => [g.series, g.books.map((x) => x.title)])).toEqual([
      ['Mistborn', ['Mistborn']],
      ['Stormlight', ['The Way of Kings', 'Words of Radiance']],
      [undefined, ['Elantris', 'Piranesi']],
    ])
  })

  it('returns nothing for an empty shelf', () => {
    expect(arrangeShelf([])).toEqual([])
  })
})
