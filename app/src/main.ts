import { createWebHistory } from 'vue-router'
import { createAnatomyApp, loadFirstView } from './app'
import { sendVisitPing } from './lib/analytics'
import { installImeCompositionGuard } from './lib/ime-composition-guard'
import { reloadForNewBuild } from './lib/recover'
import './style.css'

/**
 * A legacy `#/python/verbose` link, rewritten to `/python/verbose` before the
 * router ever sees it.
 *
 * Every link shared while this site used hash history points at a fragment, and
 * a fragment is not a path: under web history those URLs would all silently open
 * the default language instead of the one the sender meant. This runs once, at
 * boot, and replaces the entry rather than pushing, so Back still leaves the
 * site instead of bouncing between the two spellings of the same page.
 */
function upgradeLegacyHashUrl(): boolean {
  const hash = window.location.hash
  if (!hash.startsWith('#/')) return false
  const path = hash.slice(1)
  window.history.replaceState(null, '', path + window.location.search)
  return true
}

const upgradedLegacyHashUrl = upgradeLegacyHashUrl()

// One capture-phase guard, before anything can listen: on Safari and Chrome on
// macOS the Enter that commits an input-method candidate (Chinese, Japanese,
// Korean typing) arrives as a plain key="Enter" and would otherwise reach every
// Enter handler in a half-typed state.
installImeCompositionGuard()

// Every built page arrives with its route already rendered (scripts/prerender.ts); hydrate that
// rather than rebuild it. A legacy hash link is the exception: `/` was prerendered, but the
// router now shows the language the hash named, so that page is rendered fresh.
const container = document.getElementById('app') as HTMLElement
const prerendered = container.hasChildNodes() && !upgradedLegacyHashUrl
const { app, router } = createAnatomyApp(createWebHistory(), prerendered)

/**
 * The page's own files would not download. The prerendered tour is complete and its links are real,
 * so it stays exactly as it is: mounting the app over it would only replace it with an error.
 */
function keepStaticPage() {
  const bar = document.createElement('div')
  bar.setAttribute('role', 'status')
  bar.className =
    'fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-3 border-t border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
  bar.textContent = 'You can read this page, but its interactive parts did not load.'
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.className = 'cursor-pointer font-semibold underline'
  retry.textContent = 'Try again'
  retry.addEventListener('click', () => void reloadForNewBuild(true))
  bar.append(retry)
  document.body.append(bar)
}

async function start() {
  try {
    await loadFirstView(router)
  } catch (error) {
    console.error('[anatomy] failed to load the first view', error)
    if (await reloadForNewBuild()) return
    // An empty page is mounted anyway: AnatomyPage tries again and says so if it cannot.
    if (prerendered) return keepStaticPage()
  }
  app.mount(container)
}

void start()

sendVisitPing()
