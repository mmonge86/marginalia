import { useEffect, useRef, useState } from 'react'
import { BookDialog } from './components/BookDialog'
import { BookPage } from './components/BookPage'
import { CommandPalette } from './components/CommandPalette'
import { EntryDialog, type EntryDraft } from './components/EntryDialog'
import { ImportPage } from './components/ImportPage'
import { RecallPage } from './components/RecallPage'
import { Shelf } from './components/Shelf'
import { ToastProvider } from './components/toast'
import { TopBar } from './components/TopBar'
import { Welcome } from './components/Welcome'
import { useRecall } from './hooks/useRecall'
import { navigate, useRoute } from './hooks/useRoute'
import { useShelf } from './hooks/useShelf'
import type { Book } from './lib/types'

export function App() {
  return (
    <ToastProvider>
      <Marginalia />
    </ToastProvider>
  )
}

function Marginalia() {
  const route = useRoute()
  const shelf = useShelf()
  const recall = useRecall()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [bookDialog, setBookDialog] = useState<Book | 'new' | null>(null)
  const [entryDraft, setEntryDraft] = useState<EntryDraft | null>(null)
  const [showSpoilers, setShowSpoilers] = useState(false)

  const books = shelf?.groups.flatMap((g) => g.books) ?? []
  const selectedId = route.view === 'shelf' ? (route.bookId ?? books[0]?.id) : undefined
  const selected = books.find((b) => b.id === selectedId)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  // A new view starts at the top, with focus on it rather than on whatever was clicked.
  const mainRef = useRef<HTMLElement>(null)
  const viewKey = route.view === 'shelf' ? `book:${selectedId}` : route.view
  const entryId = route.view === 'shelf' ? route.entryId : undefined
  useEffect(() => {
    if (entryId) return
    scrollTo({ top: 0 })
    mainRef.current?.focus({ preventScroll: true })
  }, [viewKey, entryId])

  useEffect(() => {
    document.title =
      selected && route.view === 'shelf' ? `${selected.title} · Marginalia` : 'Marginalia'
  }, [selected, route.view])

  return (
    <>
      <div className="wall" data-view={route.view}>
        <TopBar
          route={route}
          dueCount={recall?.cards.length ?? 0}
          onSearch={() => setPaletteOpen(true)}
        />
        {shelf && books.length > 0 && (
          <Shelf
            groups={shelf.groups}
            entryCounts={shelf.entryCounts}
            currentId={selectedId}
            onOpen={(bookId) => navigate({ view: 'shelf', bookId })}
            onAddBook={() => setBookDialog('new')}
          />
        )}
      </div>

      <main className="page" ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
        {route.view === 'recall' ? (
          <RecallPage session={recall} />
        ) : route.view === 'import' ? (
          <ImportPage />
        ) : !shelf ? null : selectedId ? (
          <BookPage
            key={selectedId}
            bookId={selectedId}
            focusEntryId={route.entryId}
            showSpoilers={showSpoilers}
            onToggleSpoilers={() => setShowSpoilers((s) => !s)}
            onAddEntry={() =>
              selected && setEntryDraft({ bookId: selected.id, bookTitle: selected.title })
            }
            onEditEntry={(entry) =>
              selected && setEntryDraft({ bookId: selected.id, bookTitle: selected.title, entry })
            }
            onEditBook={setBookDialog}
          />
        ) : (
          <Welcome onAddBook={() => setBookDialog('new')} />
        )}
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <BookDialog book={bookDialog} onClose={() => setBookDialog(null)} />
      <EntryDialog
        draft={entryDraft}
        onClose={() => setEntryDraft(null)}
        onSaved={(entry) => navigate({ view: 'shelf', bookId: entry.bookId, entryId: entry.id })}
      />
    </>
  )
}
