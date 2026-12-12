import { useEffect, useState } from 'react'
import { toDayKey, type DayKey } from '../lib/dates'

/** Today's date as a day key; updates past midnight if the app stays open. */
export function useToday(): DayKey {
  const [today, setToday] = useState(() => toDayKey(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setToday(toDayKey(new Date())), 60_000)
    return () => clearInterval(timer)
  }, [])
  return today
}
