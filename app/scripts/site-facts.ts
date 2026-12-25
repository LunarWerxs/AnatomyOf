/**
 * The numbers and dates the site states about itself, from the commit and the catalog.
 *
 * The shipped text (index.html and the .md/.txt files in public/) writes them as {{DATE}},
 * {{LANGUAGES}}, {{CONCEPTS}} and {{TOURS}}. Written out by hand they went stale one file at a time.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')

function git(...args: string[]): string {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return '' // A source archive without git.
  }
}

/** The commit's own date, so building one commit twice gives the same site. */
export const siteDate = git('log', '-1', '--format=%cs') || new Date().toISOString().slice(0, 10)

/** The commit being built; dist/build.txt carries it so a deploy can be checked from outside. */
export const siteCommit = git('rev-parse', 'HEAD') || 'unknown'

// Read as text: vite.config.ts uses this file, and importing the catalog there would pull every
// tour into the config bundle. gen-catalog writes these lines as JSON.
const catalogSource = readFileSync(join(ROOT, 'src/data/catalog.generated.ts'), 'utf8')
const count = (category: string) => catalogSource.split(`"category":"${category}"`).length - 1

export const languageCount = count('language')
export const conceptCount = count('concept')

const FACTS: Record<string, string> = {
  DATE: siteDate,
  LANGUAGES: String(languageCount),
  CONCEPTS: String(conceptCount),
  TOURS: String(languageCount + conceptCount),
}

export function fillFacts(text: string): string {
  return text.replace(/\{\{([A-Z]+)\}\}/g, (placeholder, name: string) => {
    const value = FACTS[name]
    if (value === undefined) throw new Error(`site-facts: unknown placeholder ${placeholder}`)
    return value
  })
}
