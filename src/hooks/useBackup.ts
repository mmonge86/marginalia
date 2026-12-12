import { repository } from '../db'
import { backupFileName, parseBackup } from '../lib/backup'

/** Export to a downloaded JSON file, and restore from one. */
export function useBackup() {
  async function exportToFile() {
    const backup = await repository.exportBackup()
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(backup.exportedAt)
    link.click()
    URL.revokeObjectURL(url)
  }

  /** Throws a `BackupError` with a readable message when the file is not a backup. */
  async function importFromFile(file: File) {
    const backup = parseBackup(await file.text())
    await repository.restoreBackup(backup)
    return { books: backup.books.length, entries: backup.entries.length }
  }

  return { exportToFile, importFromFile }
}
