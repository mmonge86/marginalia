/** "tomorrow", "in 6 days", "in 2 months": when a card comes back. */
export function inDays(days: number): string {
  if (days <= 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days < 30) return `in ${days} days`
  if (days < 365) {
    const months = Math.round(days / 30)
    return months === 1 ? 'in a month' : `in ${months} months`
  }
  const years = Math.round(days / 365)
  return years === 1 ? 'in a year' : `in ${years} years`
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

const ARTICLES = new Set(['the', 'a', 'an', 'el', 'la', 'los', 'las'])

/** Two initials for a character's avatar: "Waxillium Ladrian" → "WL". */
export function initials(name: string): string {
  const words = name
    .replace(/["“][^"”]*["”]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !ARTICLES.has(w.toLocaleLowerCase()))
  const caps = words.filter((w) => /^\p{Lu}/u.test(w))
  const picked = caps.length > 1 ? [caps[0], caps.at(-1)!] : caps.length ? caps : words.slice(0, 1)
  return picked.map((w) => w[0]).join('') || '?'
}
