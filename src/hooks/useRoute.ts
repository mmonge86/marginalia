import { useEffect, useState } from 'react'

export type Route =
  { view: 'shelf'; bookId?: string; entryId?: string } | { view: 'recall' } | { view: 'import' }

/** `#recall`, `#import`, `#book/<id>` and `#book/<id>/<entryId>`; anything else is the shelf. */
export function parseRoute(hash: string): Route {
  const [view, bookId, entryId] = hash.replace(/^#\/?/, '').split('/')
  if (view === 'recall' || view === 'import') return { view }
  if (view === 'book' && bookId) return { view: 'shelf', bookId, entryId }
  return { view: 'shelf' }
}

export function routeHref(route: Route): string {
  if (route.view !== 'shelf') return `#${route.view}`
  if (!route.bookId) return '#shelf'
  return `#book/${route.bookId}${route.entryId ? `/${route.entryId}` : ''}`
}

export function navigate(route: Route) {
  location.hash = routeHref(route)
}

/** The current view, kept in the URL hash so Back works and links can be shared. */
export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(location.hash))
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return route
}
