import { repository } from '../db'
import { navigate } from '../hooks/useRoute'
import { buildSampleLibrary } from '../lib/sample'
import { Icon } from './Icon'
import { useToast } from './toast'

/** First visit: an empty shelf and three ways to fill it. */
export function Welcome({ onAddBook }: { onAddBook: () => void }) {
  const toast = useToast()

  async function loadSample() {
    const plan = buildSampleLibrary(new Date().toISOString(), () => crypto.randomUUID())
    await repository.applyImport(plan)
    navigate({ view: 'shelf', bookId: plan.books[0].id })
    toast('Sample shelf added', () => {
      void repository.removeImport(plan).then(() => navigate({ view: 'shelf' }))
    })
  }

  return (
    <div className="empty" style={{ maxWidth: 680 }}>
      <h3>Your shelf is empty</h3>
      <p>
        Keep the lines, characters and lore you want to remember from each book, then let Daily
        Recall bring them back before they fade.
      </p>
      <div className="actions">
        <button className="btn" onClick={onAddBook}>
          <Icon name="plus" />
          Add a book
        </button>
        <a className="btn secondary" href="#import">
          <Icon name="upload" />
          Import from Kindle
        </a>
        <button className="btn secondary" onClick={() => void loadSample()}>
          <Icon name="book" />
          Try a sample shelf
        </button>
      </div>
    </div>
  )
}
