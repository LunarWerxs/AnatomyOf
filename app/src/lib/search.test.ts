/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import { languages } from '../data'
import { matchesQuery } from './search'

const find = (query: string) =>
  languages
    .filter((lang) => matchesQuery(query, [lang.name, ...lang.extensions, ...(lang.aliases ?? [])]))
    .map((lang) => lang.id)

describe('sidebar search', () => {
  it('finds languages by the names people actually type', () => {
    const expected: Record<string, string> = {
      golang: 'go',
      'objective c': 'objectivec',
      'c sharp': 'csharp',
      'visual basic': 'vbnet',
      cplusplus: 'cpp',
      'c plus plus': 'cpp',
      js: 'javascript',
      ts: 'typescript',
      'github actions': 'ci',
    }
    for (const [query, id] of Object.entries(expected)) expect(find(query)).toContain(id)
  })

  it('still matches names, symbols and extensions, and shows everything when empty', () => {
    expect(find('C++')).toContain('cpp')
    expect(find('.rs')).toContain('rust')
    expect(find('  ')).toHaveLength(languages.length)
    expect(find('no such language')).toEqual([])
    expect(find('-')).not.toHaveLength(languages.length)
  })
})
