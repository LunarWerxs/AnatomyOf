/// <reference types="bun" />
// Exercises splitInline's contract: split on `backticks` first (so `*` and `**`
// inside code remain literal), then parse **bold** and *italic* in prose.
import { describe, expect, it } from 'bun:test'
import { splitInline } from './inline'

describe('splitInline', () => {
  it('returns a single text segment for plain text', () => {
    expect(splitInline('just plain text')).toEqual([{ kind: 'text', text: 'just plain text' }])
  })

  it('marks a single backtick-wrapped run as code', () => {
    expect(splitInline('call `foo()` now')).toEqual([
      { kind: 'text', text: 'call ' },
      { kind: 'code', text: 'foo()' },
      { kind: 'text', text: ' now' },
    ])
  })

  it('parses **bold** and *italic* emphasis in prose', () => {
    expect(splitInline('use **bold** and *italic* here')).toEqual([
      { kind: 'text', text: 'use ' },
      { kind: 'bold', text: 'bold' },
      { kind: 'text', text: ' and ' },
      { kind: 'italic', text: 'italic' },
      { kind: 'text', text: ' here' },
    ])
  })

  it('gives backticks precedence so inner * and ** stay literal code', () => {
    expect(splitInline('`**not bold**` and `*not italic*` and **real bold**')).toEqual([
      { kind: 'code', text: '**not bold**' },
      { kind: 'text', text: ' and ' },
      { kind: 'code', text: '*not italic*' },
      { kind: 'text', text: ' and ' },
      { kind: 'bold', text: 'real bold' },
    ])
  })

  it('does not treat spaced * operators as italic emphasis', () => {
    expect(splitInline('compute 2 * 3 * 4 in place')).toEqual([
      { kind: 'text', text: 'compute 2 * 3 * 4 in place' },
    ])
  })

  it('alternates code/text across multiple backtick runs', () => {
    const result = splitInline('`a` and `b` and `c`')
    expect(result.map((s) => s.kind)).toEqual(['code', 'text', 'code', 'text', 'code'])
    expect(result.map((s) => s.text)).toEqual(['a', ' and ', 'b', ' and ', 'c'])
  })

  it('drops empty segments produced by adjacent or edge backticks', () => {
    expect(splitInline('`code` at the start')).toEqual([
      { kind: 'code', text: 'code' },
      { kind: 'text', text: ' at the start' },
    ])
    expect(splitInline('ends with `code`')).toEqual([
      { kind: 'text', text: 'ends with ' },
      { kind: 'code', text: 'code' },
    ])
  })

  it('returns an empty array for an empty string', () => {
    expect(splitInline('')).toEqual([])
  })

  it('treats an odd trailing backtick as the start of a code run', () => {
    expect(splitInline('a`b')).toEqual([
      { kind: 'text', text: 'a' },
      { kind: 'code', text: 'b' },
    ])
  })
})
