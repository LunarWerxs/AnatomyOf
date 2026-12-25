import type { LanguageDef, LanguageMeta } from '../lib/types'
import { catalog, loaders } from './catalog.generated'

// The sidebar + router only need lightweight metadata for EVERY language; each
// language's heavy annotations/examples load on demand via loadLanguage() below,
// so they stay out of the entry bundle. `catalog`/`loaders` are generated from the
// per-language data files by scripts/gen-catalog.ts (the single source of truth).

// Ranked ascending by popularity; unranked entries (concepts) fall to the end via
// the stable sort. Catalog order is not display order, see gen-catalog.ts.
export const languages: LanguageMeta[] = [...catalog].sort(
  (a, b) => (a.popularity ?? Number.POSITIVE_INFINITY) - (b.popularity ?? Number.POSITIVE_INFINITY),
)

export const defaultLanguage: LanguageMeta =
  catalog.find((lang) => lang.id === 'python') ?? catalog[0]

/** The entry a URL's language segment names, or the default for a missing or unknown one. */
export function languageFor(id: unknown): LanguageMeta {
  return languages.find((lang) => lang.id === id) ?? defaultLanguage
}

const loaded = new Map<string, LanguageDef>()

/**
 * Lazily load a language's FULL definition (annotations + examples), one dynamic
 * import() per language, so its content stays out of the entry bundle until the
 * language is selected. Falls back to the default language for an unknown id.
 */
export function loadLanguage(id: string): Promise<LanguageDef> {
  const load = loaders[id] ?? loaders[defaultLanguage.id]
  return load().then((def) => {
    loaded.set(id, def)
    return def
  })
}

/**
 * A definition that has already finished loading, or null. The first render reads this instead
 * of awaiting, because a hydrating render has to match the prerendered HTML on its first pass
 * (see loadFirstView in app.ts).
 */
export function loadedLanguage(id: string): LanguageDef | null {
  return loaded.get(id) ?? null
}
