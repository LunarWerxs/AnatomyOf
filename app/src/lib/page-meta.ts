import { readableOn } from './contrast'
import type { LanguageDef } from './types'

/**
 * What a page calls itself. Shared by the browser, which updates the tab as the reader moves
 * between tours, and scripts/prerender.ts, which writes the same words into every file.
 */
export const ORIGIN = 'https://anatomyof.lunarwerx.com'
export const SITE_TITLE = 'AnatomyOf: Interactive, Annotated Source File Tours'

type Titled = Pick<LanguageDef, 'article' | 'titleWord' | 'titleNoun'>

/** "Anatomy of a Python file" / "Anatomy of a Website": the page's H1. */
export function headline(def: Titled): string {
  const noun = def.titleNoun === undefined ? 'file' : def.titleNoun
  return `Anatomy of ${def.article} ${def.titleWord}${noun ? ` ${noun}` : ''}`.replace(/\s+/g, ' ')
}

export function pageTitle(def: Titled): string {
  return `${headline(def)} | AnatomyOf`
}

/** Variant URLs point search at the tour's own page, so they share its canonical. */
export function canonicalUrl(id: string): string {
  return `${ORIGIN}/${id}/`
}

/** The graph-paper backdrop's colour per theme (--gp-bg in style.css). */
export const PAGE_BACKGROUND = { light: '#fafaf9', dark: '#0b0c0f' } as const

/** WCAG's minimum for large text, which the H1 is. */
const TITLE_CONTRAST = 3

/** The brand colour as the H1 shows it: nudged only in a theme where it would not read. */
export function titleColors(accentHex: string): { light: string; dark: string } {
  return {
    light: readableOn(accentHex, PAGE_BACKGROUND.light, TITLE_CONTRAST),
    dark: readableOn(accentHex, PAGE_BACKGROUND.dark, TITLE_CONTRAST),
  }
}
