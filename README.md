# Marginalia

> A reading codex for (mostly fantasy) books: keep the quotes, lore, characters and key moments you want to remember, then let spaced repetition bring them back before they fade.

![CI](https://github.com/mmonge86/marginalia/actions/workflows/ci.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![PWA](https://img.shields.io/badge/PWA-offline-5a0fc8)

![Marginalia showing Dracula: a shelf of book spines, the book's cover, a featured quote and entry cards, one of them blurred as a spoiler](docs/screenshot.png)

## Features

- **A shelf of spines.** Books in the same series share a cloth colour and stand together in reading order. Busier books get thicker spines.
- **Typed entries.** Quotes (with who said them), lessons, lore, characters and key moments, each with an optional chapter and margin note.
- **Spoiler filter.** Tell the app which chapter you've reached. Entries from later chapters, and anything from later books in the series, stay blurred until you reveal them, and stay out of Daily Recall.
- **Kindle import.** Drop your `My Clippings.txt` file and review every highlight, grouped by book, before anything is added.
  - Notes are attached to their highlights.
  - Re-edited highlights and bookmarks are left out.
  - Series are detected from titles like *(The Stormlight Archive, Book 1)*.
  - Importing the same file again adds nothing.
- **Daily Recall.** A flip card asks "who said this?" or "what do you remember about this?". You grade yourself with 1–4, and SM-2 schedules the next review. New cards are capped at 10 a day, so a big import doesn't bury you.
- **⌘K search** across books and entries. It ignores case and accents.
- **Undo** for every deletion and import, through a toast.
- **Local-first and offline.** No account and no server: everything lives in your browser's IndexedDB, and the app installs as a PWA. A JSON backup lets you save your shelf and restore it anywhere.
- **Sample shelf** with public-domain books (Alice, Oz, Peter Pan, Dracula…) to try it in one click.

## Tech stack

| Layer | Tool |
|---|---|
| UI | React 19 + TypeScript (strict) |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 (`@theme` tokens) + component classes |
| Storage | IndexedDB through Dexie 4 |
| Reactivity | `useLiveQuery` (dexie-react-hooks) |
| Offline | vite-plugin-pwa (Workbox service worker, web manifest) |
| Fonts | Literata + Plus Jakarta Sans, self-hosted with Fontsource |
| Tests | Vitest + fake-indexeddb |
| README screenshot and icons | Playwright (reproducible scripts) |
| Lint / format | oxlint + Prettier |
| CI | GitHub Actions |

## Architecture

```
src/
├── lib/                  # Pure logic, no React and no database: fully unit-tested
│   ├── clippings.ts      # My Clippings.txt → clippings (notes, edits, series)
│   ├── importPlan.ts     # clippings → new books and entries, skipping duplicates
│   ├── sm2.ts            # SM-2 scheduling and the daily queue
│   ├── spoilers.ts       # chapter and series spoiler rules
│   ├── backup.ts         # JSON backup format and validation
│   ├── recall.ts         # what each flip card asks
│   ├── shelf.ts          # spine order
│   ├── spines.ts         # spine colour and size
│   ├── search.ts         # ⌘K search
│   └── sample.ts         # public-domain sample shelf
├── db/
│   ├── db.ts             # Dexie schema (books, entries, reviews)
│   └── repository.ts     # every write: transactions, undo snapshots, backup
├── hooks/                # live queries and UI wiring (useShelf, useRecall, useKindleImport…)
└── components/           # presentation only
```

Dependencies only point down: `lib` knows nothing about React or Dexie, `db` builds on `lib`, and hooks join the two for the components.

### Design decisions

- **Local-first, no backend.** A reading journal is personal, and nothing in it needs a server. IndexedDB holds hundreds of megabytes, works offline and keeps data private. Because a browser can clear site data, the app offers a **JSON backup**. Restoring merges by id, so it never deletes what isn't in the file.
- **`useLiveQuery` instead of TanStack Query.** TanStack Query caches *remote* state that can go stale. Here the source of truth is local, and Dexie already tells every query when the tables it read change. A write anywhere re-renders exactly what depends on it, with no cache to invalidate.
- **A repository for every write.** Components never touch the tables directly. Rules such as "every entry is born with a review state" and "deleting a book deletes its entries and reviews" live in one place and run in one transaction. Deletions return a snapshot, so Undo is a single `restore(snapshot)`.
- **The clock and ids are injected.** `createRepository(db, { now, today, newId })` and `planImport(…, { now, newId })` take them as arguments, so the tests are deterministic.
- **Idempotent import.** Each clipping gets a stable key (`title|kind|location`) that is stored on the entry. Kindle never edits a clipping in place, it appends a new one, so the parser keeps the last version of each key.
- **Days, not timestamps.** Reviews are scheduled on `YYYY-MM-DD` calendar days, so time zones and daylight saving can't move a review to another day.
- **SM-2 with Anki's first Easy.** The classic ladder is 1 → 6 → interval × ease days. "Easy" on a brand-new card jumps straight to 4 days, and new cards are capped per day.
- **Spoilers wait.** A blurred flip card makes no sense, so entries ahead of the reader stay in the review queue until the reader gets there. Kindle imports carry no chapter, so they are never chapter spoilers: if you highlighted it, you've read it.
- **Hash routing and native `<dialog>`.** With three views, `#recall`, `#import` and `#book/<id>` are enough, and the browser's Back button works. Static hosting needs no rewrites. `showModal()` brings focus trapping, Escape and a backdrop without a modal library.
- **Self-hosted fonts.** Fontsource ships the variable fonts with the app, so the service worker can precache them. Only the Latin subsets are precached.

### Visual direction

A lamplit bookshelf at night, opening onto a warm paper page.

| Token | Hex | Role |
|---|---|---|
| night | `#0E1428` | The shelf wall, the recall card front |
| lamp | `#FFB65E` | Glow, focus rings, the selected spine's outline |
| cream | `#FFE9BE` | The featured quote and the recall answer |
| clay | `#D95D39` | Primary actions, quotes |
| sage | `#7B9E89` | Characters, success |
| paper | `#FFF8EC` | The page |

- **Type.** Literata, a serif designed for long reading on screens, carries titles, quotes and entries. Plus Jakarta Sans carries the interface.
- **The signature element is the shelf.** Spine height comes from the title, and the cloth colour comes from the series (earth tones, with lettering checked for contrast). The selected spine lifts with an amber outline, and a 3D cover below repeats its cloth.
- **Motion.** It answers your actions: the flip card, the sliding filter indicator, staggered cards when you change book or filter, and a highlight when you jump to an entry. `prefers-reduced-motion` turns all of it off.
- **Themes.** Light and dark follow the system through CSS `light-dark()`.

## Development

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests
npm run lint
npm run typecheck
npm run build        # production build with the service worker, in dist/
npm run screenshot   # regenerates docs/screenshot.png (needs the dev server and Chrome)
npm run icons        # renders scripts/icon.svg into the PWA icons
```

## Roadmap

- [x] Typed entries with chapters, margin notes and a spoiler filter
- [x] Kindle `My Clippings.txt` importer with preview
- [x] Daily Recall with SM-2
- [x] Offline PWA and JSON backup
- [ ] "Previously on…" series recap built from your entries before you start the next book
- [ ] Photo OCR for paper books
- [ ] Anki and Markdown export
- [ ] Optional sync between devices

## License

[MIT](LICENSE)
