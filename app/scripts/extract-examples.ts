/** Writes every code example to <dir>/<id>/<variant>/example<ext>, for compile-examples.sh. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildAnatomy } from '../src/lib/anatomy'
import type { ExampleVariant } from '../src/lib/types'
import { defs } from './defs'

const out = process.argv[2]
if (!out) throw new Error('usage: bun run scripts/extract-examples.ts <dir>')

for (const def of defs) {
  for (const variant of Object.keys(def.examples ?? {}) as ExampleVariant[]) {
    const dir = join(out, def.id, variant)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `example${def.extensions[0]}`), `${buildAnatomy(def, variant).code}\n`)
  }
}
