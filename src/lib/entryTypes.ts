import type { EntryType } from './types'

export const ENTRY_TYPES: readonly EntryType[] = ['quote', 'lesson', 'lore', 'character', 'moment']

export const ENTRY_LABELS: Record<EntryType, { one: string; many: string }> = {
  quote: { one: 'Quote', many: 'Quotes' },
  lesson: { one: 'Lesson', many: 'Lessons' },
  lore: { one: 'Lore', many: 'Lore' },
  character: { one: 'Character', many: 'Characters' },
  moment: { one: 'Key moment', many: 'Key moments' },
}

export function countLabel(type: EntryType, n: number): string {
  const { one, many } = ENTRY_LABELS[type]
  return `${n} ${(n === 1 ? one : many).toLowerCase()}`
}
