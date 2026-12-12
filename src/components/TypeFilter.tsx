import { useLayoutEffect, useRef } from 'react'
import { ENTRY_LABELS, ENTRY_TYPES } from '../lib/entryTypes'
import type { EntryType } from '../lib/types'

interface TypeFilterProps {
  value: EntryType | 'all'
  counts: Record<EntryType, number>
  onChange: (value: EntryType | 'all') => void
}

/** Segmented filter with a sliding indicator under the active tab. */
export function TypeFilter({ value, counts, onChange }: TypeFilterProps) {
  const ref = useRef<HTMLDivElement>(null)
  const indicator = useRef<HTMLSpanElement>(null)
  const total = ENTRY_TYPES.reduce((n, t) => n + counts[t], 0)
  const present = ENTRY_TYPES.filter((t) => counts[t] > 0)

  useLayoutEffect(() => {
    const place = () => {
      const active = ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!active || !indicator.current) return
      indicator.current.style.left = `${active.offsetLeft}px`
      indicator.current.style.width = `${active.offsetWidth}px`
    }
    place()
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [value, counts])

  return (
    <div className="segmented" ref={ref} role="group" aria-label="Show entries of kind">
      <span className="indicator" ref={indicator} />
      <button aria-pressed={value === 'all'} onClick={() => onChange('all')}>
        All {total}
      </button>
      {present.map((type) => (
        <button
          key={type}
          aria-pressed={value === type}
          style={{ '--k': `var(--k-${type})` } as React.CSSProperties}
          onClick={() => onChange(type)}
        >
          <i />
          {ENTRY_LABELS[type].many} {counts[type]}
        </button>
      ))}
    </div>
  )
}
