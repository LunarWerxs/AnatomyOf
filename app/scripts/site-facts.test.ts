import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { catalog } from '../src/data/catalog.generated'
import { conceptCount, fillFacts, languageCount, siteDate } from './site-facts'

const APP_ROOT = resolve(import.meta.dirname, '..')

describe('site facts', () => {
  it('count what the catalog lists', () => {
    expect(conceptCount).toBe(catalog.filter((entry) => entry.category === 'concept').length)
    expect(languageCount + conceptCount).toBe(catalog.length)
    expect(siteDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('fill known placeholders and refuse unknown ones', () => {
    expect(fillFacts('{{LANGUAGES}} + {{CONCEPTS}}')).toBe(`${languageCount} + ${conceptCount}`)
    expect(() => fillFacts('{{LANGAUGES}}')).toThrow('unknown placeholder')
    // GitHub Actions expressions in the CI tour are not placeholders.
    expect(fillFacts('${{ github.ref }}')).toBe('${{ github.ref }}')
  })

  it('no shipped text states a count or an update date by hand', () => {
    const shipped = readdirSync(join(APP_ROOT, 'public'))
      .filter((file) => /\.(md|txt|html)$/.test(file))
      .map((file) => join(APP_ROOT, 'public', file))
    for (const path of [...shipped, join(APP_ROOT, 'index.html')]) {
      const text = readFileSync(path, 'utf8')
      expect(text, path).not.toMatch(
        /\b\d+ (programming languages|languages|language tours|concept|non-code)/,
      )
      expect(text, path).not.toMatch(/(Last updated: |"dateModified": ")\d{4}/)
    }
  })
})
