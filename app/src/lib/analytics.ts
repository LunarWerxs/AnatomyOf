// Anonymous visit ping to the LunarWerx update-check endpoint. One fire-and-forget GET per
// browser session, from the live site only. It carries a random install id, the UI language, the
// timezone, the site the visit came from (never the page) and whether this is a first visit; the
// server adds country and a timestamp (90-day retention). No cookies, nothing readable back.
// Honors Do Not Track / Global Privacy Control, and a failure can never affect the app.

const PING_URL = 'https://studio.connectionsapi.com/v1/app/anatomyof/latest'
const LIVE_HOST = 'anatomyof.lunarwerx.com'
const ID_KEY = 'anatomyof:visitor-id'
const SESSION_KEY = 'anatomyof:pinged'

/** Development, previews and self-hosted copies are not visits to this site. */
export function countsVisits(
  hostname: string,
  nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean },
): boolean {
  return hostname === LIVE_HOST && nav.doNotTrack !== '1' && !nav.globalPrivacyControl
}

/** Which site a visit came from. The path and query stay here: they can name what was read. */
export function referrerOrigin(referrer: string): string | null {
  try {
    const { origin } = new URL(referrer)
    return origin === 'null' ? null : origin
  } catch {
    return null
  }
}

export function sendVisitPing() {
  try {
    if (!countsVisits(window.location.hostname, navigator)) return
    if (sessionStorage.getItem(SESSION_KEY)) return
    sessionStorage.setItem(SESSION_KEY, '1')
    let id = localStorage.getItem(ID_KEY)
    const firstVisit = !id
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(ID_KEY, id)
    }
    const params = new URLSearchParams({ iid: id })
    if (navigator.language) params.set('locale', navigator.language)
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz) params.set('tz', tz)
    const from = referrerOrigin(document.referrer)
    if (from) params.set('ref', from)
    if (firstVisit) params.set('new', '1')
    // no-cors: the request still reaches the server (that IS the ping); the opaque response
    // is discarded, the id rides ?iid= because no-cors forbids custom headers.
    fetch(`${PING_URL}?${params.toString()}`, { mode: 'no-cors', keepalive: true }).catch(() => {})
  } catch {
    // storage/fetch unavailable (private mode, extensions), analytics silently skipped
  }
}
