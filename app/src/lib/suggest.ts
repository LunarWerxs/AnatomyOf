// Where language/concept suggestions go. The Suggest form opens the visitor's
// own mail client (mailto:) pre-addressed here: no backend, no third-party
// service, no keys. A visitor without one gets the address and a GitHub issue instead.
export const SUGGEST_DEST_EMAIL = 'lunarwerx@gmail.com'

const SUBJECT = 'AnatomyOf: suggestion'

export function suggestionMailto(suggestion: string): string {
  const body = `Suggestion: ${suggestion.trim()}`
  return `mailto:${SUGGEST_DEST_EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(body)}`
}

export function suggestionIssueUrl(suggestion: string): string {
  const title = `Suggestion: ${suggestion.trim()}`
  return `https://github.com/LunarWerxs/AnatomyOf/issues/new?title=${encodeURIComponent(title)}`
}
