import { ENTRY_LABELS } from '../lib/entryTypes'
import { initials } from '../lib/format'
import type { Entry } from '../lib/types'
import { Icon } from './Icon'

interface EntryCardProps {
  entry: Entry
  index: number
  veiled: boolean
  flash: boolean
  onReveal: () => void
  onEdit: () => void
  onDelete: () => void
}

export function KindTag({ type }: { type: Entry['type'] }) {
  return (
    <span className="kind">
      <i />
      {ENTRY_LABELS[type].one}
    </span>
  )
}

export function EntryCard({
  entry,
  index,
  veiled,
  flash,
  onReveal,
  onEdit,
  onDelete,
}: EntryCardProps) {
  const where = [
    entry.chapter !== undefined && `Chapter ${entry.chapter}`,
    entry.page !== undefined && `p. ${entry.page}`,
    entry.source === 'kindle' && 'Kindle',
  ].filter(Boolean)

  return (
    <article
      id={`entry-${entry.id}`}
      className={`card${veiled ? ' veil' : ''}${flash ? ' flash' : ''}`}
      style={{ '--k': `var(--k-${entry.type})`, '--n': Math.min(index, 12) } as React.CSSProperties}
    >
      <KindTag type={entry.type} />
      {entry.type === 'quote' ? (
        <>
          <blockquote>“{entry.text}”</blockquote>
          {entry.speaker && <p className="speaker">{entry.speaker}</p>}
        </>
      ) : entry.type === 'character' && entry.title ? (
        <>
          <div className="person">
            <span className="avatar" aria-hidden="true">
              {initials(entry.title)}
            </span>
            <h4>{entry.title}</h4>
          </div>
          <p className="body">{entry.text}</p>
        </>
      ) : (
        <>
          {entry.title && <h4>{entry.title}</h4>}
          <p className="body" style={entry.title ? undefined : { marginTop: 12 }}>
            {entry.text}
          </p>
        </>
      )}
      {entry.note && (
        <div className="margin-note">
          <Icon name="pen" />
          <span>{entry.note}</span>
        </div>
      )}
      <div className="card-meta">
        <span>{where.join(', ')}</span>
        <span className="tools">
          <button className="icon-btn" onClick={onEdit} aria-label="Edit entry" title="Edit">
            <Icon name="pen" />
          </button>
          <button className="icon-btn" onClick={onDelete} aria-label="Delete entry" title="Delete">
            <Icon name="trash" />
          </button>
        </span>
      </div>
      {veiled && (
        <button className="reveal" onClick={onReveal}>
          <Icon name="eye" />
          Reveal spoiler
        </button>
      )}
    </article>
  )
}
