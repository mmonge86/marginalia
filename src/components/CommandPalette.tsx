import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db'
import { navigate, type Route } from '../hooks/useRoute'
import { ENTRY_LABELS } from '../lib/entryTypes'
import { searchLibrary } from '../lib/search'
import { spineStyle } from '../lib/spines'
import { Icon } from './Icon'
import { Modal } from './Modal'

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label="Search your notes" className="palette">
      <PaletteBody onClose={onClose} />
    </Modal>
  )
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const library = useLiveQuery(async () => {
    const [books, entries] = await Promise.all([db.books.toArray(), db.entries.toArray()])
    return { books, entries, byId: new Map(books.map((b) => [b.id, b])) }
  })

  const result = library
    ? searchLibrary(query, library.books, library.entries)
    : { books: [], entries: [] }
  const hits: Route[] = [
    ...result.books.map((b): Route => ({ view: 'shelf', bookId: b.id })),
    ...result.entries.map((e): Route => ({ view: 'shelf', bookId: e.bookId, entryId: e.id })),
  ]
  const current = Math.min(active, Math.max(hits.length - 1, 0))

  function go(i: number) {
    const hit = hits[i]
    if (!hit) return
    onClose()
    navigate(hit)
  }

  const option = (index: number) => ({
    role: 'option' as const,
    id: `hit-${index}`,
    'aria-selected': index === current,
    onClick: () => go(index),
    onMouseMove: () => setActive(index),
  })

  return (
    <>
      <div className="palette-input">
        <Icon name="search" />
        <input
          data-autofocus
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={hits.length ? `hit-${current}` : undefined}
          placeholder="Search books, quotes, characters…"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const step = e.key === 'ArrowDown' ? 1 : -1
              setActive((current + step + hits.length) % Math.max(hits.length, 1))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              go(current)
            }
          }}
        />
        <kbd>esc</kbd>
      </div>
      <ul className="palette-list" id="palette-list" role="listbox" aria-label="Results">
        {result.books.length > 0 && (
          <li className="group-label" role="presentation">
            {query.trim() ? 'Books' : 'Jump to a book'}
          </li>
        )}
        {result.books.map((b, index) => {
          const s = spineStyle(b, 0)
          return (
            <li key={b.id} {...option(index)}>
              <span className="swatch" style={{ '--cloth': s.cloth } as React.CSSProperties} />
              <span>
                <b>{b.title}</b>
                <span>{[b.author, b.series].filter(Boolean).join(', ')}</span>
              </span>
            </li>
          )
        })}
        {result.entries.length > 0 && (
          <li className="group-label" role="presentation">
            Entries
          </li>
        )}
        {result.entries.map((e, index) => (
          <li key={e.id} {...option(result.books.length + index)}>
            <span
              className="swatch"
              style={{ '--cloth': `var(--k-${e.type})` } as React.CSSProperties}
            />
            <span>
              <b>{e.title ?? `“${e.text}”`}</b>
              <span>
                {ENTRY_LABELS[e.type].one} in {library?.byId.get(e.bookId)?.title}
              </span>
            </span>
          </li>
        ))}
        {query.trim() && hits.length === 0 && (
          <li className="group-label" role="presentation">
            Nothing matches “{query.trim()}”
          </li>
        )}
      </ul>
    </>
  )
}
