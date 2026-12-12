import { useState } from 'react'
import { db, repository } from '../db'
import {
  attachNotes,
  groupByBook,
  parseClippings,
  type ClippingGroup,
  type ClippingWithNote,
} from '../lib/clippings'
import { planImport } from '../lib/importPlan'

export interface ImportPreview {
  groups: ClippingGroup<ClippingWithNote>[]
  /** Keys already on the shelf: shown greyed out and unticked. */
  alreadyImported: ReadonlySet<string>
  skipped: number
}

export interface ImportResult {
  books: number
  entries: number
}

/**
 * The drag-and-drop import: read the file, preview it grouped by book,
 * then store the clippings the reader ticked.
 */
export function useKindleImport() {
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load(file: File) {
    setError(null)
    const { clippings, skipped } = parseClippings(await file.text())
    if (clippings.length === 0) {
      setPreview(null)
      setError('No highlights found. Is this the My Clippings.txt file from your Kindle?')
      return
    }
    const alreadyImported = await repository.importedKeys()
    setPreview({ groups: groupByBook(attachNotes(clippings)), alreadyImported, skipped })
  }

  async function apply(selectedKeys: ReadonlySet<string>): Promise<ImportResult> {
    if (!preview) return { books: 0, entries: 0 }
    const selected = preview.groups
      .flatMap((g) => g.clippings)
      .filter((c) => selectedKeys.has(c.key))
    const plan = planImport(selected, {
      existingBooks: await db.books.toArray(),
      existingKeys: await repository.importedKeys(),
      now: new Date().toISOString(),
      newId: () => crypto.randomUUID(),
    })
    await repository.applyImport(plan)
    setPreview(null)
    return { books: plan.books.length, entries: plan.entries.length }
  }

  return { preview, error, load, apply, cancel: () => setPreview(null) }
}
