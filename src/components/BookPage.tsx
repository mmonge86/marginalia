import { useEffect, useState } from 'react'
import { repository } from '../db'
import { useBookEntries } from '../hooks/useBookEntries'
import { countLabel, ENTRY_TYPES } from '../lib/entryTypes'
import { spineStyle } from '../lib/spines'
import type { Book, Entry, EntryType } from '../lib/types'
import { EntryCard } from './EntryCard'
import { Icon } from './Icon'
import { useToast } from './toast'
import { TypeFilter } from './TypeFilter'

interface BookPageProps {
  bookId: string
  focusEntryId?: string
  showSpoilers: boolean
  onToggleSpoilers: () => void
  onAddEntry: () => void
  onEditEntry: (entry: Entry) => void
  onEditBook: (book: Book) => void
}

export function BookPage(props: BookPageProps) {
  const { bookId, focusEntryId, showSpoilers, onToggleSpoilers } = props
  const view = useBookEntries(bookId)
  const toast = useToast()
  const [type, setType] = useState<EntryType | 'all'>('all')
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    if (!focusEntryId || !view) return
    document.getElementById(`entry-${focusEntryId}`)?.scrollIntoView({ block: 'center' })
  }, [focusEntryId, view])

  if (view === undefined) return null
  if (view === null) {
    return (
      <div className="empty">
        <h3>This book is no longer on your shelf</h3>
        <p>It may have been deleted. Pick another spine above.</p>
      </div>
    )
  }

  const { book, entries, counts } = view
  const filtered = entries.filter((v) => type === 'all' || v.entry.type === type)
  const featured = entries.find((v) => v.entry.type === 'quote' && !v.spoiler)?.entry
  const anySpoilers = entries.some((v) => v.spoiler)
  const spine = spineStyle(book, entries.length)
  const mix = ENTRY_TYPES.filter((t) => counts[t] > 0)

  async function remove(entry: Entry) {
    const snapshot = await repository.deleteEntry(entry.id)
    toast('Entry deleted', () => void repository.restore(snapshot))
  }

  return (
    <>
      <section className="hero">
        <div className="book3d" aria-hidden="true">
          <div
            className="cover"
            style={{ '--cloth': spine.cloth, '--ink-on': spine.ink } as React.CSSProperties}
          >
            <span className="cover-title">{book.title}</span>
            <span className="cover-author">{book.author}</span>
          </div>
        </div>

        <div>
          {book.series && (
            <span className="chip">
              <Icon name="book" />
              {book.series}
              {book.seriesIndex !== undefined && `, book ${book.seriesIndex}`}
            </span>
          )}
          <h2>{book.title}</h2>
          {book.author && <p className="byline">{book.author}</p>}

          <div className="stats">
            <div className="big">
              {entries.length}
              <small>{entries.length === 1 ? 'entry' : 'entries'}</small>
            </div>
            {mix.length > 0 && (
              <div className="mix">
                <div className="segbar" aria-hidden="true">
                  {mix.map((t) => (
                    <i
                      key={t}
                      style={{ '--k': `var(--k-${t})`, flex: counts[t] } as React.CSSProperties}
                    />
                  ))}
                </div>
                <p>{mix.map((t) => countLabel(t, counts[t])).join(', ')}</p>
              </div>
            )}
          </div>

          <ReadingProgress book={book} />

          <div className="actions">
            <button className="btn" onClick={props.onAddEntry}>
              <Icon name="plus" />
              Add an entry
            </button>
            <button className="btn secondary" onClick={() => props.onEditBook(book)}>
              <Icon name="pen" />
              Edit book
            </button>
          </div>
        </div>

        {featured ? (
          <figure className="featured">
            <span className="label">
              <Icon name="spark" />A line you kept
            </span>
            <blockquote>{featured.text}</blockquote>
            <figcaption>{featured.speaker ?? book.author}</figcaption>
          </figure>
        ) : (
          <figure className="featured none">
            <span className="label">
              <Icon name="pen" />
              No favourite line yet
            </span>
            <blockquote>
              {counts.quote > 0
                ? 'Your quotes from this book are further on. They show up here once you get there.'
                : 'The first quote you save from this book shows up here.'}
            </blockquote>
          </figure>
        )}
      </section>

      {entries.length > 0 ? (
        <>
          <div className="toolbar">
            <TypeFilter value={type} counts={counts} onChange={setType} />
            {anySpoilers && (
              <button className="switch" aria-pressed={showSpoilers} onClick={onToggleSpoilers}>
                <span className="track" />
                Show spoilers
              </button>
            )}
          </div>
          <div className={`cards${focusEntryId ? ' still' : ''}`} key={`${book.id}-${type}`}>
            {filtered.map(({ entry, spoiler }, i) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                index={i}
                veiled={
                  spoiler && !showSpoilers && !revealed.has(entry.id) && entry.id !== focusEntryId
                }
                flash={entry.id === focusEntryId}
                onReveal={() => setRevealed(new Set(revealed).add(entry.id))}
                onEdit={() => props.onEditEntry(entry)}
                onDelete={() => void remove(entry)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 40 }}>
          <h3>The margins are empty</h3>
          <p>
            Save the first line, character or idea you want to keep from this book, or bring in your
            Kindle highlights.
          </p>
          <div className="actions">
            <button className="btn" onClick={props.onAddEntry}>
              <Icon name="plus" />
              Add an entry
            </button>
            <a className="btn secondary" href="#import">
              <Icon name="upload" />
              Import from Kindle
            </a>
          </div>
        </div>
      )}
    </>
  )
}

/** Where the reader is: entries past this chapter count as spoilers. */
function ReadingProgress({ book }: { book: Book }) {
  return (
    <div className="progress">
      {!book.finished && (
        <label>
          Read up to chapter{' '}
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={book.currentChapter ?? ''}
            placeholder="0"
            aria-describedby="progress-hint"
            onChange={(e) => {
              const n = e.target.valueAsNumber
              void repository.updateBook(book.id, {
                currentChapter: Number.isNaN(n) ? undefined : Math.max(0, Math.floor(n)),
              })
            }}
          />
        </label>
      )}
      <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
        <input
          type="checkbox"
          checked={book.finished}
          style={{ width: 18, height: 18, accentColor: 'var(--color-clay)' }}
          onChange={(e) => void repository.updateBook(book.id, { finished: e.target.checked })}
        />
        Finished
      </label>
      <span id="progress-hint" className="sr-only">
        Entries from later chapters stay blurred until you reach them.
      </span>
    </div>
  )
}
