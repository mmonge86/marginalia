import { useState, type FormEvent } from 'react'
import { repository } from '../db'
import { ENTRY_LABELS, ENTRY_TYPES } from '../lib/entryTypes'
import type { Entry, EntryType } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './toast'

export type EntryDraft = { bookId: string; bookTitle: string; entry?: Entry }

interface EntryDialogProps {
  draft: EntryDraft | null
  onClose: () => void
  onSaved: (entry: Entry) => void
}

export function EntryDialog({ draft, onClose, onSaved }: EntryDialogProps) {
  return (
    <Modal
      open={draft !== null}
      onClose={onClose}
      label={draft?.entry ? 'Edit entry' : 'New entry'}
    >
      {draft && <EntryForm draft={draft} onDone={onClose} onSaved={onSaved} />}
    </Modal>
  )
}

const HEADING_PLACEHOLDER: Record<Exclude<EntryType, 'quote'>, string> = {
  lesson: 'What it taught you',
  lore: 'A place, a rule, a kind of magic',
  character: 'Their name',
  moment: 'What happened, in a few words',
}

function EntryForm({
  draft,
  onDone,
  onSaved,
}: {
  draft: EntryDraft
  onDone: () => void
  onSaved: (e: Entry) => void
}) {
  const toast = useToast()
  const existing = draft.entry
  const [type, setType] = useState<EntryType>(existing?.type ?? 'quote')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [text, setText] = useState(existing?.text ?? '')
  const [speaker, setSpeaker] = useState(existing?.speaker ?? '')
  const [chapter, setChapter] = useState(existing?.chapter?.toString() ?? '')
  const [note, setNote] = useState(existing?.note ?? '')
  const isQuote = type === 'quote'

  async function save(e: FormEvent) {
    e.preventDefault()
    const n = Number.parseInt(chapter, 10)
    const fields = {
      type,
      text: text.trim(),
      title: !isQuote ? title.trim() || undefined : undefined,
      speaker: isQuote ? speaker.trim() || undefined : undefined,
      chapter: Number.isNaN(n) ? undefined : n,
      note: note.trim() || undefined,
    }
    if (existing) {
      await repository.updateEntry(existing.id, fields)
      toast('Entry updated')
      onSaved(existing)
    } else {
      const added = await repository.addEntry({ ...fields, bookId: draft.bookId })
      toast('Entry saved', () => void repository.deleteEntry(added.id))
      onSaved(added)
    }
    onDone()
  }

  return (
    <form className="form" onSubmit={save}>
      <h3>{existing ? 'Edit entry' : `New entry in ${draft.bookTitle}`}</h3>
      <fieldset className="kinds">
        <legend>Kind</legend>
        {ENTRY_TYPES.map((t) => (
          <label key={t}>
            <input
              type="radio"
              name="kind"
              value={t}
              checked={type === t}
              onChange={() => setType(t)}
            />
            <span style={{ '--k': `var(--k-${t})` } as React.CSSProperties}>
              <i />
              {ENTRY_LABELS[t].one}
            </span>
          </label>
        ))}
      </fieldset>
      {!isQuote && (
        <label className="field">
          Heading
          <input
            type="text"
            value={title}
            placeholder={HEADING_PLACEHOLDER[type]}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
      )}
      <label className="field">
        {isQuote ? 'Quote' : 'Text'}
        <textarea
          rows={4}
          required
          data-autofocus
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="pair">
        {isQuote && (
          <label className="field">
            Who says it
            <input type="text" value={speaker} onChange={(e) => setSpeaker(e.target.value)} />
          </label>
        )}
        <label className="field">
          Chapter
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={chapter}
            aria-describedby="chapter-hint"
            onChange={(e) => setChapter(e.target.value)}
          />
          <span id="chapter-hint" className="hint">
            Stays blurred until you read that far
          </span>
        </label>
      </div>
      <label className="field">
        Margin note
        <input
          type="text"
          value={note}
          placeholder="Why it stayed with you"
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="form-row">
        <button type="button" className="btn secondary" onClick={onDone}>
          Cancel
        </button>
        <button className="btn">Save entry</button>
      </div>
    </form>
  )
}
