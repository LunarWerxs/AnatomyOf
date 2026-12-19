import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { splitInline } from '../src/lib/inline'

const APP_ROOT = resolve(import.meta.dirname, '..')
const readApp = (rel: string) => readFileSync(resolve(APP_ROOT, rel), 'utf8')

/** Exact plain() flattening used by scripts/prerender.ts via splitInline. */
const plain = (s: string): string =>
  splitInline(s)
    .map((seg) => seg.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()

describe('prerender plain() stripping (F-04)', () => {
  it('strips **bold**, *italic*, and `code` markers while keeping backtick content and spaced * intact', () => {
    expect(plain('Use **bold** and *italic* with `a * b` and 2 * 3')).toBe(
      'Use bold and italic with a * b and 2 * 3',
    )
    expect(plain('Keep `**literal**` and `*also literal*` untouched')).toBe(
      'Keep **literal** and *also literal* untouched',
    )
  })

  it('prerender.ts implements plain() via splitInline', () => {
    const src = readApp('scripts/prerender.ts')
    expect(src).toContain('splitInline(s)')
  })
})

describe('prerender sitemap & public docs (F-03, F-11)', () => {
  it('sitemap URL builder in prerender.ts includes /llms.txt, /llms-full.txt, and /pricing.md', () => {
    const src = readApp('scripts/prerender.ts')
    expect(src).toMatch(/loc:\s*`[^`]*\/llms\.txt`/)
    expect(src).toMatch(/loc:\s*`[^`]*\/llms-full\.txt`/)
    expect(src).toMatch(/loc:\s*`[^`]*\/pricing\.md`/)

    const sitemapPath = resolve(APP_ROOT, 'dist', 'sitemap.xml')
    if (existsSync(sitemapPath)) {
      const xml = readFileSync(sitemapPath, 'utf8')
      expect(xml).toContain('<loc>https://anatomyof.lunarwerx.com/llms.txt</loc>')
      expect(xml).toContain('<loc>https://anatomyof.lunarwerx.com/llms-full.txt</loc>')
      expect(xml).toContain('<loc>https://anatomyof.lunarwerx.com/pricing.md</loc>')
    }
  })

  it('public/llms.txt and public/llms-full.txt avoid retired #/python/verbose and studio.connections.icu', () => {
    for (const rel of ['public/llms.txt', 'public/llms-full.txt']) {
      const content = readApp(rel)
      expect(content).not.toContain('#/python/verbose')
      expect(content).not.toContain('studio.connections.icu')
    }
  })

  it('unused public/icons.svg is removed (F-11)', () => {
    expect(existsSync(resolve(APP_ROOT, 'public/icons.svg'))).toBe(false)
  })
})
