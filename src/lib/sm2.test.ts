import { describe, expect, it } from 'vitest'
import { addDays, toDayKey } from './dates'
import { dueQueue, isDue, MIN_EASE, newReviewState, previewIntervals, review } from './sm2'

const TODAY = '2026-12-12'

describe('review', () => {
  it('follows the SM-2 interval ladder 1 → 6 → interval × ease on Good', () => {
    let s = newReviewState('e1', TODAY)
    s = review(s, 3, TODAY)
    expect(s.interval).toBe(1)
    s = review(s, 3, s.due)
    expect(s.interval).toBe(6)
    s = review(s, 3, s.due)
    expect(s.interval).toBe(Math.round(6 * s.ease))
    expect(s.repetitions).toBe(3)
  })

  it('keeps ease unchanged on Good, raises it on Easy, lowers it on Hard', () => {
    const s = newReviewState('e1', TODAY)
    expect(review(s, 3, TODAY).ease).toBeCloseTo(2.5)
    expect(review(s, 4, TODAY).ease).toBeCloseTo(2.6)
    expect(review(s, 2, TODAY).ease).toBeCloseTo(2.36)
  })

  it('resets repetitions and schedules tomorrow on Again', () => {
    let s = newReviewState('e1', TODAY)
    s = review(review(review(s, 3, TODAY), 3, TODAY), 3, TODAY)
    const failed = review(s, 1, TODAY)
    expect(failed.repetitions).toBe(0)
    expect(failed.interval).toBe(1)
    expect(failed.due).toBe('2026-12-13')
  })

  it('never lets ease fall below the SM-2 floor', () => {
    let s = newReviewState('e1', TODAY)
    for (let i = 0; i < 20; i++) s = review(s, 1, TODAY)
    expect(s.ease).toBe(MIN_EASE)
  })

  it('records the review day and computes due across month and year ends', () => {
    let s = newReviewState('e1', '2026-12-28')
    s = review(review(s, 3, '2026-12-28'), 3, '2026-12-28')
    expect(s.due).toBe('2027-01-03')
    expect(s.lastReviewed).toBe('2026-12-28')
  })
})

describe('dueQueue', () => {
  it('returns due entries, most overdue first', () => {
    const states = [
      { ...newReviewState('later', TODAY), due: '2026-12-20' },
      { ...newReviewState('today', TODAY), due: TODAY },
      { ...newReviewState('overdue', TODAY), due: '2026-12-01' },
    ]
    expect(dueQueue(states, TODAY).map((s) => s.entryId)).toEqual(['overdue', 'today'])
    expect(isDue(states[0], TODAY)).toBe(false)
  })
})

describe('previewIntervals', () => {
  it('shows what each grade would schedule', () => {
    expect(previewIntervals(newReviewState('e1', TODAY), TODAY)).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1 })
  })
})

describe('dates', () => {
  it('formats local calendar days and adds across leap years', () => {
    expect(toDayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
})
