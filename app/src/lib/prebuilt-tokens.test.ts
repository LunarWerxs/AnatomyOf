/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import { python } from '../data/python'
import { splitInline } from './inline'
import { peekPrebuiltTokens, prebuiltTokens } from './prebuilt-tokens'

const GENERATED_FILES = import.meta.glob('../data/tokens.generated/*.json')

describe('Shiki themes dependency (F-01)', () => {
  it('resolves @shikijs/themes/one-dark-pro and @shikijs/themes/one-light', async () => {
    const dark = (await import('@shikijs/themes/one-dark-pro')).default
    const light = (await import('@shikijs/themes/one-light')).default
    expect(dark.name).toBe('one-dark-pro')
    expect(light.name).toBe('one-light')
  })
})

describe('prebuiltTokens for inline CodeChip snippets (F-09)', () => {
  it('returns null without throwing when a grammar or snippet is absent', async () => {
    expect(await prebuiltTokens('no-such-lang', 'x')).toBeNull()
    expect(await prebuiltTokens('python', '__never_in_any_snippet__')).toBeNull()
  })

  it('returns prebuilt dark-theme tokens for inline CodeChip snippets in python annotations', async () => {
    if (!GENERATED_FILES['../data/tokens.generated/python.json']) return

    const chips = python.annotations
      .flatMap((a) => [...splitInline(a.body), ...splitInline(a.details)])
      .filter((s) => s.kind === 'code')
      .map((s) => s.text)

    expect(chips).toContain('import os')
    for (const chip of chips.slice(0, 5)) {
      const tokens = await prebuiltTokens('python', chip)
      expect(tokens).not.toBeNull()
      expect(tokens?.map((line) => line.map((t) => t.content).join('')).join('\n')).toBe(chip)
      expect(peekPrebuiltTokens('python', chip)).toEqual(tokens)
    }
  })
})
