/// <reference types="bun" />
// getHighlighter/highlight wrap real Shiki (already a project dependency,
// resolved from node_modules with no network call) with this module's own
// contract: reject with a named error for a grammar/theme nobody registered,
// and never return a color too faint for the panel. The static tables
// (CODE_THEMES, CODE_THEME_CHROME) are checked directly since they are the
// part every component actually imports.
import { describe, expect, it } from 'bun:test'
import { contrast } from './contrast'
import {
  CODE_THEME,
  CODE_THEME_CHROME,
  CODE_THEMES,
  getHighlighter,
  highlight,
} from './highlighter'

describe('theme tables', () => {
  it('CODE_THEME points at the dark entry of CODE_THEMES', () => {
    expect(CODE_THEME).toBe(CODE_THEMES.dark)
    expect(CODE_THEMES).toEqual({ dark: 'one-dark-pro', light: 'one-light' })
  })

  it('CODE_THEME_CHROME defines bg/fg/gutter for both theme keys', () => {
    expect(Object.keys(CODE_THEME_CHROME).sort()).toEqual(['dark', 'light'])
    for (const key of Object.keys(CODE_THEMES) as Array<keyof typeof CODE_THEMES>) {
      const chrome = CODE_THEME_CHROME[key]
      expect(chrome.bg).toMatch(/^#[0-9a-f]{6}$/i)
      expect(chrome.fg).toMatch(/^#[0-9a-f]{6}$/i)
      expect(chrome.gutter.length).toBeGreaterThan(0)
    }
    // The two themes must actually differ, or the traffic-light easter egg
    // would toggle to something visually identical.
    expect(CODE_THEME_CHROME.dark.bg).not.toBe(CODE_THEME_CHROME.light.bg)
  })
})

describe('getHighlighter', () => {
  it('rejects with a named error for a grammar nobody registered, before touching the network', async () => {
    await expect(getHighlighter('not-a-real-language')).rejects.toThrow(
      'No Shiki grammar registered for "not-a-real-language"',
    )
  }, 20_000)

  it('rejects with a named error for a theme nobody registered', async () => {
    await expect(getHighlighter('python', 'not-a-real-theme')).rejects.toThrow(
      'No Shiki theme registered for "not-a-real-theme"',
    )
  }, 20_000)

  it('resolves a real highlighter that has actually loaded the requested language and theme', async () => {
    const highlighter = await getHighlighter('python', 'one-dark-pro')
    expect(highlighter.getLoadedLanguages()).toContain('python')
    expect(highlighter.getLoadedThemes()).toContain('one-dark-pro')
  }, 20_000)
})

describe('highlight', () => {
  it('returns the exact code with every color readable on its panel, in both themes', async () => {
    const code = '# a comment\ndef greet(self, name: str) -> None:\n    print(f"hi {name}")'
    for (const key of Object.keys(CODE_THEMES) as Array<keyof typeof CODE_THEMES>) {
      const lines = await highlight(code, 'python', key)
      expect(lines.map((line) => line.map((t) => t.content).join('')).join('\n')).toBe(code)
      for (const token of lines.flat()) {
        if (!token.color) continue
        expect(contrast(token.color, CODE_THEME_CHROME[key].bg)).toBeGreaterThanOrEqual(4.5)
      }
    }
  }, 20_000)
})
