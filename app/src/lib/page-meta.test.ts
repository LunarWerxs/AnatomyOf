/// <reference types="bun" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { canonicalUrl, headline, PAGE_BACKGROUND, pageTitle, SITE_TITLE } from './page-meta'

const read = (rel: string) => readFileSync(resolve(import.meta.dirname, '../..', rel), 'utf8')

describe('page titles', () => {
  it('adds "file" by default and drops the noun for concepts', () => {
    expect(headline({ article: 'a', titleWord: 'Python' })).toBe('Anatomy of a Python file')
    expect(headline({ article: 'a', titleWord: 'Website', titleNoun: '' })).toBe(
      'Anatomy of a Website',
    )
    expect(pageTitle({ article: 'an', titleWord: 'Ada' })).toBe(
      'Anatomy of an Ada file | AnatomyOf',
    )
    expect(canonicalUrl('rust')).toBe('https://anatomyof.lunarwerx.com/rust/')
  })

  it('agrees with the shell and the stylesheet it repeats', () => {
    expect(read('index.html')).toContain(`<title>${SITE_TITLE}</title>`)
    const css = read('src/style.css')
    expect(css).toContain(`--gp-bg: ${PAGE_BACKGROUND.light};`)
    expect(css).toContain(`--gp-bg: ${PAGE_BACKGROUND.dark};`)
  })
})
