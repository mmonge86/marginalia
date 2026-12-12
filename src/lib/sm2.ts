/**
 * SM-2 spaced repetition (SuperMemo 2, Wozniak 1987), with the four-button
 * grades of a flip card instead of SM-2's 0–5 quality scale.
 */
import { addDays, type DayKey } from './dates'
import type { ReviewState } from './types'

/** 1 Again · 2 Hard · 3 Good · 4 Easy, matching the 1–4 keyboard shortcuts. */
export type Grade = 1 | 2 | 3 | 4

const QUALITY: Record<Grade, number> = { 1: 1, 2: 3, 3: 4, 4: 5 }

export const INITIAL_EASE = 2.5
export const MIN_EASE = 1.3
/** Like Anki: a card already known on first sight skips the 1-day step. */
export const EASY_FIRST_INTERVAL = 4
/** New cards introduced per day, so a large import does not flood Daily Recall. */
export const DEFAULT_NEW_PER_DAY = 10

export function newReviewState(entryId: string, today: DayKey): ReviewState {
  return { entryId, ease: INITIAL_EASE, interval: 0, repetitions: 0, due: today }
}

export function review(state: ReviewState, grade: Grade, today: DayKey): ReviewState {
  const q = QUALITY[grade]
  const ease = Math.max(MIN_EASE, state.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))

  let repetitions: number
  let interval: number
  if (q < 3) {
    repetitions = 0
    interval = 1
  } else {
    repetitions = state.repetitions + 1
    if (repetitions === 1) interval = grade === 4 ? EASY_FIRST_INTERVAL : 1
    else if (repetitions === 2) interval = Math.max(6, state.interval + 1)
    else interval = Math.round(state.interval * ease)
  }

  return {
    ...state,
    ease,
    interval,
    repetitions,
    due: addDays(today, interval),
    lastReviewed: today,
    introduced: state.introduced ?? today,
  }
}

export function isDue(state: ReviewState, today: DayKey): boolean {
  return state.due <= today
}

/** Entries due today or earlier, most overdue first. */
export function dueQueue(states: ReviewState[], today: DayKey): ReviewState[] {
  return states
    .filter((s) => isDue(s, today))
    .sort((a, b) => a.due.localeCompare(b.due) || a.ease - b.ease)
}

export function isNew(state: ReviewState): boolean {
  return state.lastReviewed === undefined
}

/**
 * Today's Daily Recall: every due review card, then at most `newPerDay` new cards
 * (minus those already introduced today), in the order they were added.
 */
export function dailyQueue(
  states: ReviewState[],
  today: DayKey,
  newPerDay = DEFAULT_NEW_PER_DAY,
  introducedToday = 0,
): ReviewState[] {
  const due = dueQueue(states, today)
  const reviews = due.filter((s) => !isNew(s))
  const fresh = due.filter(isNew).slice(0, Math.max(0, newPerDay - introducedToday))
  return [...reviews, ...fresh]
}

/** How many new cards were introduced on `today`, for `dailyQueue`'s cap. */
export function countIntroduced(states: ReviewState[], today: DayKey): number {
  return states.filter((s) => s.introduced === today).length
}

/** What each button would schedule, for the "in 6 days" hints under the buttons. */
export function previewIntervals(state: ReviewState, today: DayKey): Record<Grade, number> {
  const grades: Grade[] = [1, 2, 3, 4]
  return Object.fromEntries(grades.map((g) => [g, review(state, g, today).interval])) as Record<
    Grade,
    number
  >
}
