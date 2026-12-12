import { useEffect, useState } from 'react'
import { repository } from '../db'
import { useToday } from '../hooks/useToday'
import type { RecallSession } from '../hooks/useRecall'
import { inDays } from '../lib/format'
import { recallPrompt } from '../lib/recall'
import { previewIntervals, type Grade } from '../lib/sm2'
import type { Entry } from '../lib/types'
import { Icon } from './Icon'

const GRADES: { grade: Grade; label: string; colour: string }[] = [
  { grade: 1, label: 'Forgot', colour: '#b84a2c' },
  { grade: 2, label: 'Hard', colour: '#a86f1c' },
  { grade: 3, label: 'Knew it', colour: '#4f7a62' },
  { grade: 4, label: 'Easy', colour: '#2f3d63' },
]

const RING = 2 * Math.PI * 43

interface Graded {
  id: string
  label: string
  interval: number
}

const shortLabel = (e: Entry) => e.title ?? e.speaker ?? `“${e.text}”`

export function RecallPage({ session }: { session: RecallSession | undefined }) {
  const today = useToday()
  const [flipped, setFlipped] = useState(false)
  const [graded, setGraded] = useState<Graded[]>([])
  const card = session?.cards[0]

  async function grade(g: Grade) {
    if (!card) return
    const next = await repository.recordReview(card.entry.id, g)
    setGraded((list) => [
      ...list,
      { id: card.entry.id, label: shortLabel(card.entry), interval: next.interval },
    ])
    setFlipped(false)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!card || document.querySelector('dialog[open]')) return
      if ((e.target as HTMLElement).matches('input, textarea, select, button, a')) return
      if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        setFlipped(true)
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        void grade(Number(e.key) as Grade)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  if (!session) return null
  const remaining = session.cards.length
  const done = session.doneToday
  const total = done + remaining
  const upcoming = session.cards.slice(1, 7)

  const side = (
    <aside className="panel" aria-label="Today’s progress">
      <div className="progress-ring">
        <svg viewBox="0 0 96 96" aria-hidden="true">
          <circle className="bg" cx="48" cy="48" r="43" />
          <circle
            className="fg"
            cx="48"
            cy="48"
            r="43"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - (total ? done / total : 0))}
          />
        </svg>
        <div>
          <b>
            {done}/{total}
          </b>
          <span>reviewed today</span>
        </div>
      </div>
      {(graded.length > 0 || card) && (
        <ol className="queue">
          {graded.map((g, i) => (
            <li key={`${g.id}-${i}`} className="ok">
              <i>
                <Icon name="check" size={14} />
              </i>
              <span>{g.label}</span>
              <small>{inDays(g.interval)}</small>
            </li>
          ))}
          {card && (
            <li className="now" aria-current="step">
              <i />
              <span>{shortLabel(card.entry)}</span>
            </li>
          )}
          {upcoming.map((c) => (
            <li key={c.entry.id}>
              <i />
              <span>{shortLabel(c.entry)}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="panel-note">
        Each answer sets when the entry comes back. What you know drifts weeks and months apart;
        what you forget returns tomorrow.
      </p>
    </aside>
  )

  if (!card) {
    return (
      <div className="recall">
        <div>
          <h2 className="view-title">Daily recall</h2>
          {total === 0 ? (
            <>
              <p className="view-sub">Nothing to review yet.</p>
              <div className="empty">
                <h3>Save something worth remembering</h3>
                <p>Every entry you add joins Daily Recall the same day.</p>
                <div className="actions">
                  <a className="btn" href="#shelf">
                    <Icon name="book" />
                    Go to your shelf
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="view-sub">Done for today.</p>
              <div className="done">
                <h3>Your margins are fresh</h3>
                <p>Come back tomorrow: the next cards are already scheduled.</p>
              </div>
            </>
          )}
        </div>
        {total > 0 && side}
      </div>
    )
  }

  const prompt = recallPrompt(card.entry, card.book)
  const previews = previewIntervals(card.state, today)

  return (
    <div className="recall">
      <div>
        <h2 className="view-title">Daily recall</h2>
        <p className="view-sub">{remaining} left today</p>
        <div
          className={`flip${flipped ? ' on' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={flipped ? 'Answer shown' : 'Show the answer'}
          aria-pressed={flipped}
          onClick={() => setFlipped(true)}
          onKeyDown={(e) => {
            if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
              e.preventDefault()
              e.stopPropagation()
              setFlipped(true)
            }
          }}
        >
          <div className="flip-in">
            <div className="face front" aria-hidden={flipped}>
              <span className="ask">
                <Icon name="spark" />
                {prompt.ask}
              </span>
              {prompt.front.quote && <blockquote>“{prompt.front.quote}”</blockquote>}
              {prompt.front.heading && <h3>{prompt.front.heading}</h3>}
              {prompt.front.source && <p className="source">{prompt.front.source}</p>}
              <span className="hint">
                Tap the card or press <kbd>space</kbd>
              </span>
            </div>
            <div className="face back" aria-hidden={!flipped}>
              <span className="ask">
                <Icon name="check" />
                Answer
              </span>
              {prompt.back.heading && <h3>{prompt.back.heading}</h3>}
              {prompt.back.source && <p className="source">{prompt.back.source}</p>}
              {prompt.back.text && <p className="answer">{prompt.back.text}</p>}
              {prompt.back.quote && (
                <p className="source" style={{ marginTop: 'auto' }}>
                  “{prompt.back.quote}”
                </p>
              )}
            </div>
          </div>
        </div>
        {flipped && (
          <div className="grades" role="group" aria-label="How well did you remember it?">
            {GRADES.map(({ grade: g, label, colour }) => (
              <button
                key={g}
                style={{ '--g': colour } as React.CSSProperties}
                onClick={() => void grade(g)}
                aria-keyshortcuts={String(g)}
              >
                {label}
                <span>{inDays(previews[g])}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {side}
    </div>
  )
}
