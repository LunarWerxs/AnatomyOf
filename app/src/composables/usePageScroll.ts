import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { type RouteLocationNormalized, useRouter } from 'vue-router'
import { languageFor } from '../data'

/** Long enough for a tour's swap and height animation, which is when its full height arrives. */
const RESTORE_MS = 1200
const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/**
 * What a browser does for a page that scrolls itself, for the app's own scroll container: a new
 * tour starts at the top, Back and Forward return to where the reader was, and switching between
 * the sizes of one tour leaves the position alone.
 */
export function usePageScroll(
  scroller: Ref<HTMLElement | null>,
  scrollTo: (top: number) => void,
): void {
  const router = useRouter()
  /** Scroll position by history entry (vue-router numbers them in history.state). */
  const saved = new Map<number, number>()
  const cleanups: Array<() => void> = []
  let entry = 0
  let traversing = false
  let stopRestoring: (() => void) | null = null

  const currentEntry = () => Number(window.history.state?.position ?? 0)
  const tourOf = (to: RouteLocationNormalized) => languageFor(to.params.langId).id

  /** Holds the position while the incoming tour grows to its height, until the reader scrolls. */
  function restore(top: number) {
    const until = performance.now() + RESTORE_MS
    let frame = 0
    const stop = () => {
      cancelAnimationFrame(frame)
      for (const type of USER_INPUT) window.removeEventListener(type, stop, { capture: true })
      stopRestoring = null
    }
    const step = () => {
      const el = scroller.value
      if (!el || performance.now() > until) return stop()
      if (Math.abs(el.scrollTop - top) > 1) scrollTo(top)
      frame = requestAnimationFrame(step)
    }
    for (const type of USER_INPUT) {
      window.addEventListener(type, stop, { capture: true, passive: true })
    }
    stopRestoring = stop
    step()
  }

  onMounted(() => {
    entry = currentEntry()
    cleanups.push(
      // Called for Back and Forward only, before the navigation they start runs its guards.
      router.options.history.listen(() => {
        traversing = true
      }),
      router.beforeEach(() => {
        saved.set(entry, scroller.value?.scrollTop ?? 0)
      }),
      router.afterEach((to, from, failure) => {
        const wasTraversing = traversing
        traversing = false
        if (failure) return
        stopRestoring?.()
        entry = currentEntry()
        const top = wasTraversing ? saved.get(entry) : undefined
        if (top !== undefined) restore(top)
        else if (tourOf(to) !== tourOf(from)) scrollTo(0)
      }),
    )
  })

  onBeforeUnmount(() => {
    stopRestoring?.()
    for (const cleanup of cleanups) cleanup()
  })
}
