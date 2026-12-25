/**
 * Codegen. Highlights every code example at BUILD time, so a first visit does not have to.
 *
 * ── Why this exists ──────────────────────────────────────────────────────
 * Measured 2026-09-22 (phone on slow 4G, 4x CPU): on a cold visit the code panel waited for
 * Shiki's core, its JavaScript regex engine, the language's grammar and the theme (about
 * 270 kB of script, 60-70 kB gzipped), and then tokenizing the example cost two main-thread
 * tasks of 120-175 ms. The examples are static data, so the result is the same every time.
 *
 * This runs the browser's own highlight() over every minimal and verbose example and every
 * inline snippet the dialogs show, and writes one small JSON per grammar to
 * src/data/tokens.generated/ (gitignored, rebuilt by `bun run build`).
 * src/lib/prebuilt-tokens.ts loads it. Anything not found there (a new example in `bun run dev`
 * before a rebuild, the light-theme easter egg) still goes through live Shiki.
 *
 * A snippet that has not changed since the last run is copied from that run's files, unless
 * anything that decides its colors has changed (see `stamp`). The output is the same either way.
 *
 * Format: { colors: string[], examples: { [fnv1a(code)]: [[text, colorIndex], ...][] } }
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildAnatomy } from '../src/lib/anatomy'
import { fnv1a } from '../src/lib/code-hash'
import { highlight } from '../src/lib/highlighter'
import { splitInline } from '../src/lib/inline'
import type { ExampleVariant } from '../src/lib/types'
import { defs } from './defs'

const ROOT = join(import.meta.dir, '..')
const OUT = join(ROOT, 'src', 'data', 'tokens.generated')
const STAMP_FILE = join(OUT, 'stamp.txt')

type Lines = [string, number][][]
type TokenFile = { colors: string[]; examples: Record<string, Lines> }

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const version = (name: string) => JSON.parse(read(`node_modules/${name}/package.json`)).version

/** Everything besides the text that decides a token's color. */
const stamp = fnv1a(
  [
    ...['shiki', '@shikijs/langs', '@shikijs/themes'].map(version),
    read('src/lib/highlighter.ts'),
    read('src/lib/contrast.ts'),
    read('scripts/gen-tokens.ts'),
  ].join('\n'),
)
const reusable = existsSync(STAMP_FILE) && readFileSync(STAMP_FILE, 'utf8') === stamp

function previous(lang: string): TokenFile | null {
  const path = join(OUT, `${lang}.json`)
  return reusable && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null
}

const byLang = new Map<string, { out: TokenFile; before: TokenFile | null }>()
let reused = 0

async function add(lang: string, text: string): Promise<void> {
  let entry = byLang.get(lang)
  if (!entry) {
    entry = { out: { colors: [], examples: {} }, before: previous(lang) }
    byLang.set(lang, entry)
  }
  const { out, before } = entry
  const hash = fnv1a(text)
  if (out.examples[hash]) return

  // Colors are numbered in the order this run meets them, reused or not, so the files never
  // depend on what an earlier run left behind.
  const colorIndex = (color: string) => {
    const known = out.colors.indexOf(color)
    return known < 0 ? out.colors.push(color) - 1 : known
  }
  const old = before?.examples[hash]
  if (before && old && old.map((l) => l.map(([t]) => t).join('')).join('\n') === text) {
    out.examples[hash] = old.map((line) =>
      line.map(([content, color]) => [content, colorIndex(before.colors[color])]),
    )
    reused += 1
    return
  }
  const lines = await highlight(text, lang)
  out.examples[hash] = lines.map((line) =>
    line.map((token) => [token.content, colorIndex(token.color ?? '')]),
  )
}

for (const def of defs) {
  for (const variant of Object.keys(def.examples ?? {}) as ExampleVariant[]) {
    await add(def.shikiLang, buildAnatomy(def, variant).code)
  }
  for (const annotation of def.annotations) {
    for (const seg of [...splitInline(annotation.body), ...splitInline(annotation.details)]) {
      if (seg.kind === 'code') await add(def.shikiLang, seg.text)
    }
  }
}

mkdirSync(OUT, { recursive: true })
for (const file of readdirSync(OUT)) {
  if (file.endsWith('.json') && !byLang.has(file.slice(0, -5))) rmSync(join(OUT, file))
}
let bytes = 0
let snippets = 0
for (const [lang, { out }] of byLang) {
  const json = JSON.stringify(out)
  bytes += json.length
  snippets += Object.keys(out.examples).length
  writeFileSync(join(OUT, `${lang}.json`), json)
}
writeFileSync(STAMP_FILE, stamp)
console.log(
  `gen-tokens: ${byLang.size} grammars, ${snippets} snippets (${reused} unchanged), ${Math.round(bytes / 1024)} kB`,
)
