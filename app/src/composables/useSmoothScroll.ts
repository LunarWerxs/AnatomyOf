import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { importChunk } from '../lib/chunk'
import { prefersReducedMotion } from '../lib/reduced-motion'

/**
 * Eased momentum scrolling (Lenis) for the app's custom scroll container.
 *
 * Wheel/trackpad scrolling glides with inertia instead of stepping, which softens
 * the sticky annotation cards' hard pin-and-release into a smooth float. Touch
 * scrolling is left native (mobile keeps its own momentum), and anyone who asks for
 * reduced motion gets the browser's default scroll. Lenis is simply never started.
 *
 * Lenis itself is imported lazily: it's a post-paint nicety that reduced-motion
 * visitors never download at all, so it has no business in the entry bundle.
 *
 * `wrapper` is the overflow container; `content` is its inner element that actually
 * holds the scrollable content (kept persistent so Lenis has a stable target even
 * while a language's view is still loading).
 *
 * Returns `scrollTo`, a jump that Lenis knows about: writing scrollTop behind its back while a
 * wheel glide is running would be undone on the next frame.
 */
export function useSmoothScroll(
  wrapper: Ref<HTMLElement | null>,
  content: Ref<HTMLElement | null>,
): { scrollTo: (top: number) => void } {
  let lenis: InstanceType<typeof import('lenis').default> | null = null
  let rafId = 0
  let disposed = false
  let cleanupListeners: (() => void) | null = null

  onMounted(async () => {
    const wrapperEl = wrapper.value
    if (!wrapperEl || prefersReducedMotion()) return
    // Lenis only smooths wheel/trackpad input. A device with no fine pointer at all (a phone)
    // never produces any, so there it would only cost an 18 kB chunk, a layout pass and a
    // scroll listener.
    if (!window.matchMedia('(any-pointer: fine)').matches) return

    let Lenis: typeof import('lenis').default
    try {
      ;({ default: Lenis } = await importChunk(() => import('lenis')))
    } catch {
      return // Smooth scroll is optional; native scrolling still works.
    }
    if (disposed) return

    lenis = new Lenis({
      wrapper: wrapperEl,
      content: content.value ?? wrapperEl,
      smoothWheel: true,
      lerp: 0.14, // smooth but responsive (higher = tighter/snappier, lower = softer)
    })

    const raf = (time: number) => {
      if (disposed || !lenis) return
      // rafId stays set while Lenis runs: it emits 'scroll' from inside raf(), and clearing the id
      // first let startRaf queue a second frame. Every frame then queued two more, which doubled
      // the work until the tab died.
      lenis.raf(time)
      rafId = lenis.isScrolling === 'smooth' && !lenis.isStopped ? requestAnimationFrame(raf) : 0
    }

    const startRaf = () => {
      if (disposed || rafId || !lenis) return
      // Reset Lenis's internal clock so resuming after an idle pause never
      // leaps forward by the entire idle duration on the first frame.
      lenis.time = 0
      rafId = requestAnimationFrame(raf)
    }

    const onScroll = () => {
      if (lenis?.isScrolling === 'smooth') startRaf()
    }

    wrapperEl.addEventListener('wheel', startRaf, { passive: true })
    const unsubVirtual = lenis.on('virtual-scroll', startRaf)
    const unsubScroll = lenis.on('scroll', onScroll)
    cleanupListeners = () => {
      wrapperEl.removeEventListener('wheel', startRaf)
      unsubVirtual()
      unsubScroll()
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    cleanupListeners?.()
    cleanupListeners = null
    if (rafId) cancelAnimationFrame(rafId)
    rafId = 0
    lenis?.destroy()
    lenis = null
  })

  function scrollTo(top: number) {
    // Lenis clamps to the height it last measured, which a page swap has just changed.
    lenis?.resize()
    lenis?.scrollTo(top, { immediate: true, force: true })
    if (wrapper.value) wrapper.value.scrollTop = top
  }

  return { scrollTo }
}
