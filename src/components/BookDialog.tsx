import { useState, type FormEvent } from 'react'
import { repository } from '../db'
import { navigate } from '../hooks/useRoute'
import type { Book } from '../lib/types'
import { Icon } from './Icon'
import { Modal } from './Modal'
import { useToast } from './toast'

interface BookDialogProps {
  /** The book to edit, or `'new'` to add one; `null` keeps the dialog closed. */
  book: Book | 'new' | null
  onClose: () => void
}

export function BookDialog({ book, onClose }: BookDialogProps) {
  return (
    <Modal
      open={book !== null}
      onClose={onClose}
      label={book === 'new' ? 'Add a book' : 'Edit book'}
    >
      {book !== null && <BookForm book={book === 'new' ? undefined : book} onDone={onClose} />}
    </Modal>
  )
}

function BookForm({ book, onDone }: { book?: Book; onDone: () => void }) {
  const toast = useToast()
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [series, setSeries] = useState(book?.series ?? '')
  const [index, setIndex] = useState(book?.seriesIndex?.toString() ?? '')

  async function save(e: FormEvent) {
    e.preventDefault()
    const n = Number.parseInt(index, 10)
    const fields = {
      title: title.trim(),
      author: author.trim() || undefined,
      series: series.trim() || undefined,
      seriesIndex: series.trim() && !Number.isNaN(n) ? n : undefined,
    }
    if (book) {
      await repository.updateBook(book.id, fields)
      toast('Book updated')
    } else {
      const added = await repository.addBook(fields)
      navigate({ view: 'shelf', bookId: added.id })
      toast('Book added')
    }
    onDone()
  }

  async function remove() {
    if (!book) return
    const snapshot = await repository.deleteBook(book.id)
    navigate({ view: 'shelf' })
    onDone()
    toast(`Deleted ${book.title}`, () => {
      void repository.restore(snapshot).then(() => navigate({ view: 'shelf', bookId: book.id }))
    })
  }

  return (
    <form className="form" onSubmit={save}>
      <h3>{book ? 'Edit book' : 'Add a book'}</h3>
      <label className="field">
        Title
        <input
          type="text"
          required
          data-autofocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="field">
        Author
        <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} />
      </label>
      <div className="pair">
        <label className="field">
          Series
          <input
            type="text"
            value={series}
            placeholder="Leave empty for a standalone"
            onChange={(e) => setSeries(e.target.value)}
          />
        </label>
        <label className="field">
          Book number in the series
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={index}
            disabled={!series.trim()}
            onChange={(e) => setIndex(e.target.value)}
          />
        </label>
      </div>
      <div className="form-row">
        {book && (
          <button type="button" className="btn quiet start" onClick={() => void remove()}>
            <Icon name="trash" />
            Delete book
          </button>
        )}
        <button type="button" className="btn secondary" onClick={onDone}>
          Cancel
        </button>
        <button className="btn">{book ? 'Save book' : 'Add book'}</button>
      </div>
    </form>
  )
}
