const KEY = 'anatomyof:recovery-reload'
const COOLDOWN_MS = 60_000

/**
 * Reload after a file failed to download, when a reload is likely to help.
 *
 * A deploy replaces every hashed file, so a tab opened before it asks for files that no longer
 * exist, and only a fresh page knows the new names. A reader who is offline has the same symptom,
 * and there a reload would swap a readable page for the browser's error page; so the site is asked
 * first. Once a minute at most, and never without storage to remember that by, so a file that is
 * really missing cannot cause a loop. Resolves false when the page is staying.
 */
export async function reloadForNewBuild(force = false): Promise<boolean> {
  try {
    const last = Number(sessionStorage.getItem(KEY))
    if (!force && Date.now() - last < COOLDOWN_MS) return false
    const response = await fetch(window.location.href, { method: 'HEAD', cache: 'no-store' })
    if (!response.ok) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}
