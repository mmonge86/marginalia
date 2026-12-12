import { describe, expect, it } from 'vitest'
import { attachNotes, groupByBook, parseClippings, parseSeries, parseTitleLine } from './clippings'

const SEP = '=========='

function block(title: string, meta: string, text = '') {
  return `${title}\r\n${meta}\r\n\r\n${text}\r\n${SEP}\r\n`
}

const FILE =
  '﻿' +
  block(
    'The Way of Kings (The Stormlight Archive, Book 1) (Sanderson, Brandon)',
    '- Your Highlight on page 12 | Location 180-182 | Added on Sunday, March 3, 2024 10:15:32 PM',
    'Life before death. Strength before weakness. Journey before destination.',
  ) +
  block(
    'The Way of Kings (The Stormlight Archive, Book 1) (Sanderson, Brandon)',
    '- Your Note on page 12 | Location 182 | Added on Sunday, March 3, 2024 10:16:00 PM',
    'The First Ideal',
  ) +
  block(
    'The Name of the Wind (Patrick Rothfuss)',
    '- Your Bookmark on Location 1406 | Added on Monday, March 4, 2024 9:00:00 AM',
  ) +
  block(
    'The Name of the Wind (Patrick Rothfuss)',
    '- Your Highlight at location 1406-07 | Added on Monday, March 4, 2024 9:01:00 AM',
    'It was a silence of three parts.',
  )

describe('parseClippings', () => {
  const { clippings, skipped } = parseClippings(FILE)

  it('reads every block, stripping the BOM and CRLF line endings', () => {
    expect(skipped).toBe(0)
    expect(clippings).toHaveLength(4)
    expect(clippings[0].title).toBe('The Way of Kings')
    expect(clippings[0].text).toBe(
      'Life before death. Strength before weakness. Journey before destination.',
    )
  })

  it('takes the author from the last parenthesised group and flips "Last, First"', () => {
    expect(clippings[0].author).toBe('Brandon Sanderson')
    expect(clippings[2].author).toBe('Patrick Rothfuss')
  })

  it('reads kind, page, location and date from the metadata line', () => {
    expect(clippings.map((c) => c.kind)).toEqual(['highlight', 'note', 'bookmark', 'highlight'])
    expect(clippings[0].page).toBe(12)
    expect(clippings[0].location).toEqual({ start: 180, end: 182 })
    expect(clippings[0].addedAt?.getFullYear()).toBe(2024)
  })

  it('expands abbreviated location ranges', () => {
    expect(clippings[3].location).toEqual({ start: 1406, end: 1407 })
  })

  it('keeps only the latest version of a re-edited highlight', () => {
    const edited =
      block(
        'Mistborn (Brandon Sanderson)',
        '- Your Highlight on Location 10-12 | Added on x',
        'old',
      ) +
      block(
        'Mistborn (Brandon Sanderson)',
        '- Your Highlight on Location 10-14 | Added on x',
        'new',
      )
    const result = parseClippings(edited).clippings
    expect(result).toHaveLength(1)
    expect(result[0].text).toBe('new')
  })

  it('gives the same key to the same clipping on every import', () => {
    expect(parseClippings(FILE).clippings.map((c) => c.key)).toEqual(clippings.map((c) => c.key))
  })

  it('reads Spanish Kindle metadata', () => {
    const es = block(
      'El nombre del viento (Patrick Rothfuss)',
      '- Tu subrayado en la página 45 | posición 690-692 | Añadido el lunes, 4 de marzo de 2024 9:01:00',
      'Era una noche silenciosa.',
    )
    const [c] = parseClippings(es).clippings
    expect(c.kind).toBe('highlight')
    expect(c.page).toBe(45)
    expect(c.location).toEqual({ start: 690, end: 692 })
    expect(c.addedAt).toBeUndefined()
  })

  it('counts malformed or empty blocks as skipped', () => {
    const bad = `just one line\n${SEP}\n` + block('Book (A)', '- Your Highlight on Location 1', '')
    expect(parseClippings(bad)).toEqual({ clippings: [], skipped: 2 })
  })

  it('returns nothing for an empty file', () => {
    expect(parseClippings('')).toEqual({ clippings: [], skipped: 0 })
  })
})

describe('parseTitleLine', () => {
  it('leaves a title without author alone', () => {
    expect(parseTitleLine('Untitled draft')).toEqual({ title: 'Untitled draft' })
  })

  it('keeps a lone parenthesised title as the title', () => {
    expect(parseTitleLine('(Notes)')).toEqual({ title: '(Notes)' })
  })
})

describe('parseSeries', () => {
  it.each([
    ['The Way of Kings (The Stormlight Archive, Book 1)', 'The Stormlight Archive', 1],
    ['Mistborn (Mistborn #1)', 'Mistborn', 1],
    ['A Clash of Kings (A Song of Ice and Fire Book 2)', 'A Song of Ice and Fire', 2],
    [
      'El temor de un hombre sabio (Crónica del asesino de reyes, Libro 2)',
      'Crónica del asesino de reyes',
      2,
    ],
    ['Dune (Dune Chronicles, Vol. 1)', 'Dune Chronicles', 1],
  ])('reads %s', (raw, series, index) => {
    expect(parseSeries(raw)).toMatchObject({ series, seriesIndex: index })
  })

  it('leaves titles without a series alone', () => {
    expect(parseSeries('The Name of the Wind')).toEqual({ title: 'The Name of the Wind' })
    expect(parseSeries('Piranesi (Hardcover)')).toEqual({ title: 'Piranesi (Hardcover)' })
  })

  it('reaches clippings and groups', () => {
    const [first] = groupByBook(parseClippings(FILE).clippings)
    expect(first).toMatchObject({ series: 'The Stormlight Archive', seriesIndex: 1 })
  })
})

describe('attachNotes', () => {
  const { clippings } = parseClippings(FILE)

  it('folds a note into the highlight it ends on and drops bookmarks', () => {
    const result = attachNotes(clippings)
    expect(result).toHaveLength(2)
    expect(result[0].note).toBe('The First Ideal')
    expect(result.some((c) => c.kind === 'bookmark')).toBe(false)
  })

  it('does not mutate the parsed clippings', () => {
    attachNotes(clippings)
    expect('note' in clippings[0]).toBe(false)
  })

  it('keeps a note with no matching highlight', () => {
    const orphan = parseClippings(
      block('Elantris (Brandon Sanderson)', '- Your Note on Location 99 | Added on x', 'Hmm'),
    ).clippings
    expect(attachNotes(orphan)).toEqual(orphan)
  })
})

describe('groupByBook', () => {
  it('groups clippings by title and author in order of appearance', () => {
    const groups = groupByBook(parseClippings(FILE).clippings)
    expect(groups.map((g) => [g.title, g.clippings.length])).toEqual([
      ['The Way of Kings', 2],
      ['The Name of the Wind', 2],
    ])
  })
})
