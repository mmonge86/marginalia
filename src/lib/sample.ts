/**
 * A sample shelf for first-time visitors, built only from public-domain books.
 * Two series show the shelf grouping, and the reading progress leaves a few
 * entries ahead of the reader so the spoiler blur has something to hide.
 */
import type { ImportPlan } from './importPlan'
import type { Book, Entry, EntryType } from './types'

type SampleEntry = [type: EntryType, text: string, extra?: Partial<Entry>]

interface SampleBook {
  book: Omit<Book, 'id' | 'addedAt'>
  entries: SampleEntry[]
}

const SAMPLE: SampleBook[] = [
  {
    book: {
      title: 'Alice’s Adventures in Wonderland',
      author: 'Lewis Carroll',
      series: 'Alice',
      seriesIndex: 1,
      finished: true,
    },
    entries: [
      ['quote', 'Curiouser and curiouser!', { speaker: 'Alice', chapter: 2 }],
      ['quote', 'We’re all mad here.', { speaker: 'The Cheshire Cat', chapter: 6 }],
      [
        'character',
        'A grinning cat that fades away until only the grin is left, and the one creature in Wonderland willing to explain how the place works.',
        { title: 'The Cheshire Cat', chapter: 6 },
      ],
      [
        'lore',
        'Everyone runs in circles, starting and stopping whenever they like, and at the end everybody has won and all must have prizes.',
        { title: 'The Caucus-race', chapter: 3 },
      ],
      [
        'lesson',
        'Alice changes size again and again and never feels right at any of them. The book keeps asking who decides what the rules are.',
        { title: 'Nobody is the right size', note: 'Read it again with the kids.' },
      ],
      [
        'moment',
        'At the trial over the stolen tarts, Alice grows back to full size, calls the court a pack of cards, and wakes up on the riverbank.',
        { title: 'The trial of the Knave', chapter: 12 },
      ],
    ],
  },
  {
    book: {
      title: 'Through the Looking-Glass',
      author: 'Lewis Carroll',
      series: 'Alice',
      seriesIndex: 2,
      currentChapter: 3,
      finished: false,
    },
    entries: [
      [
        'lore',
        'The country beyond the mirror is laid out as a giant chessboard, and Alice crosses it as a white pawn hoping to become a queen.',
        { title: 'Looking-glass chess', chapter: 2 },
      ],
      [
        'character',
        'Brisk and commanding. She shows Alice that here it takes all the running you can do to keep in the same place.',
        { title: 'The Red Queen', chapter: 2 },
      ],
      [
        'quote',
        'It’s a poor sort of memory that only works backwards.',
        { speaker: 'The White Queen', chapter: 5 },
      ],
      [
        'moment',
        'Alice steps into the eighth square and finds a golden crown on her head.',
        { title: 'Queen Alice', chapter: 9 },
      ],
    ],
  },
  {
    book: {
      title: 'The Wonderful Wizard of Oz',
      author: 'L. Frank Baum',
      series: 'Oz',
      seriesIndex: 1,
      finished: true,
    },
    entries: [
      ['quote', 'There is no place like home.', { speaker: 'Dorothy', chapter: 4 }],
      [
        'character',
        'Wants a brain from the Wizard, and turns out to be the one with the best ideas on the whole road to the Emerald City.',
        { title: 'The Scarecrow', chapter: 3 },
      ],
      [
        'lesson',
        'The Scarecrow, the Tin Woodman and the Lion each ask for something they have already shown on the way. The Wizard only hands them a symbol.',
        { title: 'You had it all along' },
      ],
      [
        'moment',
        'Toto knocks over a screen in the throne room, and the great and terrible Wizard turns out to be an ordinary man from Omaha.',
        { title: 'The man behind the screen', chapter: 15 },
      ],
    ],
  },
  {
    book: {
      title: 'The Marvelous Land of Oz',
      author: 'L. Frank Baum',
      series: 'Oz',
      seriesIndex: 2,
      finished: false,
    },
    entries: [
      [
        'lore',
        'A magic powder that brings whatever it touches to life. Tip steals it from Mombi to wake Jack Pumpkinhead.',
        { title: 'The Powder of Life', chapter: 1 },
      ],
    ],
  },
  {
    book: { title: 'Peter Pan', author: 'J. M. Barrie', finished: true },
    entries: [
      ['quote', 'All children, except one, grow up.', { chapter: 1 }],
      ['quote', 'To die will be an awfully big adventure.', { speaker: 'Peter Pan', chapter: 8 }],
      [
        'lore',
        'An island that takes a different shape in every child’s mind, found second to the right and straight on till morning.',
        { title: 'The Neverland', chapter: 1 },
      ],
      [
        'character',
        'The pirate captain who lost his hand to Peter, and who flinches at every tick of the crocodile that swallowed a clock.',
        { title: 'Captain Hook', chapter: 5 },
      ],
    ],
  },
  {
    book: { title: 'Dracula', author: 'Bram Stoker', currentChapter: 4, finished: false },
    entries: [
      [
        'character',
        'A young English solicitor sent to the Carpathians to sell a London house to a Transylvanian count.',
        { title: 'Jonathan Harker', chapter: 1 },
      ],
      [
        'quote',
        'Listen to them, the children of the night. What music they make!',
        { speaker: 'Count Dracula', chapter: 2 },
      ],
      [
        'moment',
        'A ship drifts into Whitby harbour in a storm with its captain dead and lashed to the wheel. A great dog leaps ashore and vanishes.',
        { title: 'The Demeter', chapter: 7 },
      ],
    ],
  },
  {
    book: { title: 'Frankenstein', author: 'Mary Shelley', finished: true },
    entries: [
      [
        'quote',
        'Beware; for I am fearless, and therefore powerful.',
        { speaker: 'The creature', chapter: 20 },
      ],
      [
        'lesson',
        'The creature learns kindness first and turns to violence only after everyone he meets turns him away.',
        {
          title: 'Made, not born, a monster',
          note: 'Victor’s real crime is walking away from what he made.',
        },
      ],
    ],
  },
  {
    book: { title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', finished: true },
    entries: [
      [
        'quote',
        'The only way to get rid of a temptation is to yield to it.',
        { speaker: 'Lord Henry', chapter: 2 },
      ],
      [
        'moment',
        'Dorian stabs the painting. His servants find a withered old man on the floor, and the portrait young and beautiful again.',
        { title: 'The portrait', chapter: 20 },
      ],
    ],
  },
]

export function buildSampleLibrary(now: string, newId: () => string): ImportPlan {
  const books: Book[] = []
  const entries: Entry[] = []
  // Entries list newest first, so the first one written gets the latest time.
  let second = 0
  const at = () => new Date(Date.parse(now) - 1000 * second++).toISOString()
  for (const { book, entries: list } of SAMPLE) {
    const stored: Book = { ...book, id: newId(), addedAt: now }
    books.push(stored)
    for (const [type, text, extra] of list) {
      entries.push({
        ...extra,
        id: newId(),
        bookId: stored.id,
        type,
        text,
        source: 'manual',
        createdAt: at(),
      })
    }
  }
  return { books, entries, duplicates: 0 }
}
