/** "Objective-C", "objective c" and "objectivec" are one word to someone searching. */
const squash = (text: string): string => text.replace(/[\s_-]+/g, '')

/** Whether any field contains the query, ignoring case, spaces and hyphens. Empty matches all. */
export function matchesQuery(query: string, fields: string[]): boolean {
  const wanted = query.trim().toLowerCase()
  if (!wanted) return true
  const squashed = squash(wanted)
  return fields.some((field) => {
    const text = field.toLowerCase()
    return text.includes(wanted) || (squashed !== '' && squash(text).includes(squashed))
  })
}
