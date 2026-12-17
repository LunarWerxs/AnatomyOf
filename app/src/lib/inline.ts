export type InlineKind = 'text' | 'code' | 'bold' | 'italic'

export interface InlineSegment {
  kind: InlineKind
  text: string
}

const EMPHASIS_RE =
  /\*\*([^\s*](?:[^\n*]*[^\s*])?)\*\*|(?<!\*)\*([^\s*](?:[^\n*]*[^\s*])?)\*(?!\*)/g

function splitProse(prose: string): InlineSegment[] {
  const out: InlineSegment[] = []
  let last = 0
  EMPHASIS_RE.lastIndex = 0
  for (const match of prose.matchAll(EMPHASIS_RE)) {
    const idx = match.index ?? 0
    if (idx > last) {
      out.push({ kind: 'text', text: prose.slice(last, idx) })
    }
    if (match[1] !== undefined) {
      out.push({ kind: 'bold', text: match[1] })
    } else if (match[2] !== undefined) {
      out.push({ kind: 'italic', text: match[2] })
    }
    last = idx + match[0].length
  }
  if (last < prose.length) {
    out.push({ kind: 'text', text: prose.slice(last) })
  }
  return out
}

/**
 * Split text on `backticks` first (so `*` and `**` inside code stay literal),
 * then parse `**bold**` and `*italic*` in prose segments.
 */
export function splitInline(text: string): InlineSegment[] {
  const out: InlineSegment[] = []
  const parts = text.split('`')
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (!part) continue
    if (i % 2 === 1) {
      out.push({ kind: 'code', text: part })
    } else {
      out.push(...splitProse(part))
    }
  }
  return out
}
