/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import { catalog } from '../data/catalog.generated'
import { contrast, readableOn } from './contrast'
import { PAGE_BACKGROUND, titleColors } from './page-meta'

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast('#000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(contrast('rebeccapurple', '#fff')).toBeNull()
  })
})

describe('readableOn', () => {
  it('leaves a colour alone when it already reads, or when it is not a hex colour', () => {
    expect(readableOn('#98c379', '#282c34', 4.5)).toBe('#98c379')
    expect(readableOn('', '#282c34', 4.5)).toBe('')
  })

  it('lightens on dark and darkens on light until the ratio is met', () => {
    for (const bg of ['#0b0c0f', '#fafaf9']) {
      const fixed = readableOn(bg === '#0b0c0f' ? '#000080' : '#ffff80', bg, 4.5)
      expect(contrast(fixed, bg)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('page title colours', () => {
  it('every entry reads at 3:1 or better in both themes', () => {
    const failing = catalog.flatMap((lang) => {
      const { light, dark } = titleColors(lang.accentHex)
      return [
        [`${lang.id} light`, contrast(light, PAGE_BACKGROUND.light)] as const,
        [`${lang.id} dark`, contrast(dark, PAGE_BACKGROUND.dark)] as const,
      ].filter(([, value]) => value === null || value < 3)
    })
    expect(failing).toEqual([])
  })
})
