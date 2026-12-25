/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import { countsVisits, referrerOrigin } from './analytics'

describe('visit ping', () => {
  it('counts the live site only', () => {
    expect(countsVisits('anatomyof.lunarwerx.com', {})).toBe(true)
    for (const host of [
      'localhost',
      '127.0.0.1',
      'fork.github.io',
      'anatomyof.lunarwerx.com.evil.test',
    ]) {
      expect(countsVisits(host, {})).toBe(false)
    }
  })

  it('honors Do Not Track and Global Privacy Control', () => {
    expect(countsVisits('anatomyof.lunarwerx.com', { doNotTrack: '1' })).toBe(false)
    expect(countsVisits('anatomyof.lunarwerx.com', { globalPrivacyControl: true })).toBe(false)
  })

  it('sends the referring site, never the page', () => {
    expect(referrerOrigin('https://example.com/inbox/42?q=private#x')).toBe('https://example.com')
    expect(referrerOrigin('')).toBeNull()
    expect(referrerOrigin('about:blank')).toBeNull()
  })
})
