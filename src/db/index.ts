import { toDayKey } from '../lib/dates'
import { db } from './db'
import { createRepository } from './repository'

export { db }
export const repository = createRepository(db, {
  now: () => new Date().toISOString(),
  today: () => toDayKey(new Date()),
  newId: () => crypto.randomUUID(),
})
