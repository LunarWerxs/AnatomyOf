/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import { SUGGEST_DEST_EMAIL, suggestionIssueUrl, suggestionMailto } from './suggest'

describe('suggestion links', () => {
  it('carry the trimmed suggestion, encoded', () => {
    const mail = new URL(suggestionMailto('  C# & F#  '))
    expect(mail.pathname).toBe(SUGGEST_DEST_EMAIL)
    expect(mail.searchParams.get('body')).toBe('Suggestion: C# & F#')
    expect(new URL(suggestionIssueUrl('C# & F#')).searchParams.get('title')).toBe(
      'Suggestion: C# & F#',
    )
  })
})
