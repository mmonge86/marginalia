import type { Route } from '../hooks/useRoute'
import { Icon } from './Icon'

interface TopBarProps {
  route: Route
  dueCount: number
  onSearch: () => void
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export function TopBar({ route, dueCount, onSearch }: TopBarProps) {
  const current = (view: Route['view']) => (route.view === view ? 'page' : undefined)
  return (
    <header className="topbar">
      <div className="topbar-in">
        <a className="brand" href="#shelf">
          <b aria-hidden="true">M</b>Marginalia
        </a>
        <nav className="views" aria-label="Views">
          <a href="#shelf" aria-current={current('shelf')}>
            Shelf
          </a>
          <a href="#recall" aria-current={current('recall')}>
            Recall
            {dueCount > 0 && (
              <span className="pill" aria-label={`${dueCount} due`}>
                {dueCount}
              </span>
            )}
          </a>
          <a href="#import" aria-current={current('import')}>
            Import
          </a>
        </nav>
        <button className="search-btn" onClick={onSearch}>
          <Icon name="search" />
          Search your notes
          <kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
      </div>
    </header>
  )
}
