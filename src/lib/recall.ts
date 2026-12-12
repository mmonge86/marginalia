/**
 * What each flip card asks. Quotes with a speaker become "who said this?";
 * the other kinds show their heading and ask for what you remember.
 */
import type { Book, Entry } from './types'

export interface RecallPrompt {
  ask: string
  front: { quote?: string; heading?: string; source?: string }
  back: { heading?: string; text?: string; source?: string; quote?: string }
}

export function recallPrompt(entry: Entry, book: Book): RecallPrompt {
  if (entry.type === 'quote') {
    return entry.speaker
      ? {
          ask: 'Who said this?',
          front: { quote: entry.text },
          back: { heading: entry.speaker, source: book.title, quote: entry.text },
        }
      : {
          ask: 'Which book is this from?',
          front: { quote: entry.text },
          back: { heading: book.title, source: book.author, quote: entry.text },
        }
  }

  const heading = entry.title ?? `A note from ${book.title}`
  const ask =
    entry.type === 'lesson'
      ? 'What did this teach you?'
      : entry.type === 'character'
        ? 'Who is this?'
        : 'What do you remember about this?'
  return {
    ask,
    front: { heading, source: book.title },
    back: { heading, text: entry.text },
  }
}
