/** Return the nearest ancestor `[data-region]` id from a DOM event, or null. */
export function regionFromEvent(event: Event): string | null {
  const target = event.target as {
    closest?: (selector: string) => Element | null
    parentElement?: { closest?: (selector: string) => Element | null } | null
  } | null
  const el = typeof target?.closest === 'function' ? target : target?.parentElement
  return el?.closest?.('[data-region]')?.getAttribute('data-region') ?? null
}
