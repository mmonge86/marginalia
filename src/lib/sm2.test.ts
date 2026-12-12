import { describe, expect, it } from 'vitest'
import { addDays, toDayKey } from './dates'
import {
  countIntroduced,
  dailyQueue,
  dueQueue,
  EASY_FIRST_INTERVAL,
  isDue,
  MIN_EASE,
  newReviewState,
  previewIntervals,
  review,
} from './sm2'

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

describe('Easy on a new card', () => {
  it('skips the 1-day step and keeps the 6-day step ahead of it', () => {
    let s = review(newReviewState('e1', TODAY), 4, TODAY)
    expect(s.interval).toBe(EASY_FIRST_INTERVAL)
    s = review(s, 3, s.due)
    expect(s.interval).toBe(6)
  })
})

describe('dailyQueue', () => {
  const reviewed = { ...newReviewState('old', TODAY), lastReviewed: '2026-12-01', repetitions: 2 }
  const fresh = Array.from({ length: 15 }, (_, i) => newReviewState(`new${i}`, TODAY))

  it('puts reviews first and caps new cards per day', () => {
    const queue = dailyQueue([...fresh, reviewed], TODAY, 10)
    expect(queue[0].entryId).toBe('old')
    expect(queue).toHaveLength(11)
  })

  it('counts the cards first reviewed today', () => {
    const done = review(fresh[0], 3, TODAY)
    expect(done.introduced).toBe(TODAY)
    expect(review(done, 3, done.due).introduced).toBe(TODAY)
    expect(countIntroduced([done, reviewed, fresh[1]], TODAY)).toBe(1)
  })

  it('subtracts new cards already introduced today', () => {
    expect(dailyQueue(fresh, TODAY, 10, 8)).toHaveLength(2)
    expect(dailyQueue(fresh, TODAY, 10, 12)).toHaveLength(0)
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
    expect(previewIntervals(newReviewState('e1', TODAY), TODAY)).toEqual({
      1: 1,
      2: 1,
      3: 1,
      4: EASY_FIRST_INTERVAL,
    })
  })
})

describe('dates', () => {
  it('formats local calendar days and adds across leap years', () => {
    expect(toDayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
})
