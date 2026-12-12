import { useState, type DragEvent } from 'react'
import { repository } from '../db'
import { useBackup } from '../hooks/useBackup'
import { useKindleImport, type ImportPreview } from '../hooks/useKindleImport'
import { navigate } from '../hooks/useRoute'
import { BackupError } from '../lib/backup'
import { plural } from '../lib/format'
import { Icon } from './Icon'
import { useToast } from './toast'

export function ImportPage() {
  const kindle = useKindleImport()
  const [over, setOver] = useState(false)

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file) void kindle.load(file)
  }

  return (
    <div className="import">
      <div className="head">
        <h2 className="view-title">Import from Kindle</h2>
        <p className="view-sub">
          Highlights become quotes, and your Kindle notes become margin notes. Bookmarks and
          repeated highlights are left out. Untick anything you don’t want.
        </p>
      </div>

      <div>
        <label
          className={`drop${over ? ' over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <Icon name="upload" />
          <b>Drop My Clippings.txt here</b>
          <span>
            or click to choose it. It’s in the <i>documents</i> folder when you plug in your Kindle.
          </span>
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void kindle.load(file)
              e.target.value = ''
            }}
          />
        </label>
        {kindle.error && (
          <p className="error" role="alert">
            {kindle.error}
          </p>
        )}
        <BackupPanel />
      </div>

      <div className="groups">
        {kindle.preview ? (
          <PreviewList
            key={kindle.preview.groups.length}
            preview={kindle.preview}
            onCancel={kindle.cancel}
            onApply={kindle.apply}
          />
        ) : (
          <div className="empty">
            <h3>Nothing to import yet</h3>
            <p>
              Drop your clippings file on the left to see what’s inside before anything is added.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

interface PreviewListProps {
  preview: ImportPreview
  onCancel: () => void
  onApply: ReturnType<typeof useKindleImport>['apply']
}

function PreviewList({ preview, onCancel, onApply }: PreviewListProps) {
  const toast = useToast()
  const all = preview.groups.flatMap((g) => g.clippings)
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(all.filter((c) => !preview.alreadyImported.has(c.key)).map((c) => c.key)),
  )

  function toggle(key: string, on: boolean) {
    const next = new Set(selected)
    if (on) next.add(key)
    else next.delete(key)
    setSelected(next)
  }

  async function apply() {
    const plan = await onApply(selected)
    if (!plan || plan.entries.length === 0) return
    const lastBook = plan.entries.at(-1)!.bookId
    navigate({ view: 'shelf', bookId: lastBook })
    toast(`Added ${plural(plan.entries.length, 'entry', 'entries')}`, () => {
      void repository.removeImport(plan)
    })
  }

  return (
    <>
      {preview.groups.map((group) => {
        const fresh = group.clippings.filter((c) => !preview.alreadyImported.has(c.key)).length
        return (
          <section className="group" key={`${group.title}|${group.author}`}>
            <header>
              <h4>{group.title}</h4>
              {fresh === 0 ? (
                <span className="tag">Already on your shelf</span>
              ) : (
                <span className="tag new">{plural(fresh, 'new clipping')}</span>
              )}
            </header>
            {group.clippings.map((c) => {
              const done = preview.alreadyImported.has(c.key)
              return (
                <label
                  key={c.key}
                  className={`clip${c.kind === 'note' ? ' note' : ''}${done ? ' done' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={!done && selected.has(c.key)}
                    disabled={done}
                    onChange={(e) => toggle(c.key, e.target.checked)}
                  />
                  <span>
                    {c.kind === 'note' ? c.text : `“${c.text}”`}
                    {c.page !== undefined && <small>p. {c.page}</small>}
                    {done && <small>imported</small>}
                    {c.note && <span className="margin">Your note: {c.note}</span>}
                  </span>
                </label>
              )
            })}
          </section>
        )
      })}
      {preview.skipped > 0 && (
        <p className="view-sub" style={{ margin: 0 }}>
          {plural(preview.skipped, 'block')} in the file could not be read and were left out.
        </p>
      )}
      <div className="actions" style={{ marginTop: 0 }}>
        <button className="btn" disabled={selected.size === 0} onClick={() => void apply()}>
          <Icon name="plus" />
          Add {selected.size} to my shelf
        </button>
        <button className="btn secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  )
}

function BackupPanel() {
  const backup = useBackup()
  const toast = useToast()
  const [error, setError] = useState<string | null>(null)

  return (
    <section className="backup" aria-labelledby="backup-title">
      <h3 id="backup-title">Backup</h3>
      <p>
        Your shelf lives only in this browser. Save a backup file now and then, and restore it here
        or on another device.
      </p>
      <div className="actions" style={{ marginTop: 0 }}>
        <button className="btn secondary" onClick={() => void backup.exportToFile()}>
          <Icon name="download" />
          Save a backup
        </button>
        <label className="btn secondary">
          <Icon name="upload" />
          Restore a backup
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              setError(null)
              try {
                const { books, entries } = await backup.importFromFile(file)
                toast(
                  `Restored ${plural(books, 'book')} and ${plural(entries, 'entry', 'entries')}`,
                )
              } catch (err) {
                setError(
                  err instanceof BackupError ? err.message : 'The backup could not be restored.',
                )
              }
            }}
          />
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
