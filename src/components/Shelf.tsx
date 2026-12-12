import { useEffect, useRef } from 'react'
import type { ShelfGroup } from '../lib/shelf'
import { spineStyle } from '../lib/spines'
import { plural } from '../lib/format'
import { Icon } from './Icon'

interface ShelfProps {
  groups: ShelfGroup[]
  entryCounts: ReadonlyMap<string, number>
  currentId?: string
  onOpen: (bookId: string) => void
  onAddBook: () => void
}

/** The signature element: one spine per book on a wooden plank, series side by side. */
export function Shelf({ groups, entryCounts, currentId, onOpen, onAddBook }: ShelfProps) {
  const shelfRef = useRef<HTMLDivElement>(null)
  const bookCount = groups.reduce((n, g) => n + g.books.length, 0)
  const entryCount = [...entryCounts.values()].reduce((a, b) => a + b, 0)

  // Keep the selected spine in view when it is chosen from elsewhere (search, import).
  useEffect(() => {
    const current = shelfRef.current?.querySelector<HTMLElement>('[aria-current]')
    current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [currentId])

  return (
    <section className="shelf-wrap" aria-labelledby="shelf-title">
      <div className="shelf-head">
        <h2 id="shelf-title">Your shelf</h2>
        {bookCount > 0 && (
          <span>
            {plural(bookCount, 'book')}, {plural(entryCount, 'entry', 'entries')}
          </span>
        )}
      </div>
      <div className="shelf" ref={shelfRef}>
        {groups.map((group, g) => (
          <div key={group.series ?? '—'} style={{ display: 'contents' }}>
            {g > 0 && <span className="series-gap" />}
            {group.books.map((book) => {
              const count = entryCounts.get(book.id) ?? 0
              const s = spineStyle(book, count)
              return (
                <button
                  key={book.id}
                  className={`spine${count ? '' : ' blank'}`}
                  title={
                    book.series
                      ? `${book.title} (${book.series} ${book.seriesIndex ?? ''})`
                      : book.title
                  }
                  aria-current={book.id === currentId ? 'true' : undefined}
                  style={
                    {
                      '--cloth': s.cloth,
                      '--ink-on': s.ink,
                      height: s.height,
                      width: s.width,
                    } as React.CSSProperties
                  }
                  onClick={() => onOpen(book.id)}
                >
                  {book.title}
                </button>
              )
            })}
          </div>
        ))}
        <span className="series-gap" />
        <button
          className="spine add"
          onClick={onAddBook}
          aria-label="Add a book"
          title="Add a book"
        >
          <Icon name="plus" />
        </button>
      </div>
      <div className="plank" />
    </section>
  )
}
