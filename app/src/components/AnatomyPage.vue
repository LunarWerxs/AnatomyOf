<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { languageFor, languages, loadedLanguage } from '../data'
import { loadView } from '../lib/load-view'
import { canonicalUrl, ORIGIN, pageTitle, SITE_TITLE } from '../lib/page-meta'
import { warmPrebuiltTokens } from '../lib/prebuilt-tokens'
import { reloadForNewBuild } from '../lib/recover'
import type { LanguageDef, ViewVariant } from '../lib/types'
import AnatomyView from './AnatomyView.vue'

const route = useRoute()
const router = useRouter()

// Lightweight metadata for the current route, used to validate the URL and to
// decide which full definition to load. The heavy annotations/examples come from
// loadView() below, not this array.
const meta = computed(() => languageFor(route.params.langId))
// The FULL definition loads on demand per language. Keep the previously-loaded one
// visible until the next resolves so switching languages doesn't flash empty, and
// guard against out-of-order resolution when the route changes mid-load.
// On a prerendered page the definition was loaded before hydration (loadFirstView in app.ts)
// and is used from the first render, which is what makes that render match the HTML.
const language = ref<LanguageDef | null>(loadedLanguage(meta.value.id))
/** The current route's tour could not be downloaded, retries included. */
const failed = ref(false)
const retrying = ref(false)

// 'visual' only counts once the loaded definition actually carries a diagram,
// so /python/visual falls back instead of rendering an empty panel.
const variant = computed<ViewVariant>(() => {
  const requested = route.params.variant
  if (requested === 'verbose') return 'verbose'
  if (requested === 'visual' && language.value?.visual?.panels.length) return 'visual'
  return 'minimal'
})

// Monotonic id for the in-flight load. Only the newest one may commit, so a slow
// chunk that lands after the user has moved on is discarded instead of yanking the
// page back. Comparing against the route id alone is not enough: two loads of the
// SAME id can be in flight after a there-and-back-again click.
let latest = 0

async function load(id: string): Promise<void> {
  const mine = ++latest
  if (language.value?.id === id) {
    failed.value = false
    return
  }
  // The code panel's first render reads build-time tokens (scripts/gen-tokens.ts), one small
  // file per grammar. Only the very first load fetches it alongside the definition, where that
  // is a real cold-start win; after that it waits until the definition has landed AND this is
  // still the current route, so a language merely passed through on a quick click-through never
  // costs a request. Concept pages render a mockup, not code. Shiki itself only loads if an
  // example was not prebuilt, or for the light-theme easter egg.
  const cold = language.value === null
  if (cold && meta.value.category !== 'concept') warmPrebuiltTokens(meta.value.shikiLang)
  try {
    const def = await loadView(id)
    if (mine !== latest) return
    language.value = def
    failed.value = false
    if (!cold && def.category !== 'concept') warmPrebuiltTokens(def.shikiLang)
  } catch (error) {
    console.error(`[anatomy] failed to load language "${id}"`, error)
    if (mine !== latest) return
    // The URL already names the new tour, so a reload opens its prerendered page.
    if (await reloadForNewBuild()) return
    if (mine === latest) failed.value = true
  }
}

watch(() => meta.value.id, load, { immediate: true })

async function retry() {
  retrying.value = true
  await load(meta.value.id)
  // Some browsers remember a failed module for the life of the page; only a reload clears that.
  if (failed.value) await reloadForNewBuild(true)
  retrying.value = false
}

// Every prerendered file has its own title and canonical; moving between tours has to keep them
// true, or a bookmark, a shared tab and the history list all name the page the visit started on.
if (!import.meta.env.SSR) {
  watch(
    [language, () => route.params.langId] as const,
    ([def, langId]) => {
      if (!def || def.id !== meta.value.id) return
      document.title = langId ? pageTitle(def) : SITE_TITLE
      document
        .querySelector('link[rel="canonical"]')
        ?.setAttribute('href', langId ? canonicalUrl(def.id) : `${ORIGIN}/`)
    },
    { immediate: true },
  )
}

// Normalize garbage URLs (e.g. /python/wat) back to a real route.
watchEffect(() => {
  const { langId, variant: v } = route.params
  const langOk = !langId || languages.some((lang) => lang.id === langId)
  const variantOk = !v || v === 'minimal' || v === 'verbose' || v === 'visual'
  // A /visual URL on an entry that has no diagram falls back once it has loaded.
  const visualOk =
    v !== 'visual' || language.value?.id !== meta.value.id || !!language.value.visual?.panels.length
  if (!langOk || !variantOk || !visualOk) {
    router.replace(`/${meta.value.id}/${variant.value}`)
  }
})

function setVariant(value: ViewVariant) {
  router.push(`/${meta.value.id}/${value}`)
}
</script>

<template>
  <div v-if="failed" role="alert" class="mx-auto max-w-md px-6 py-24 text-center">
    <h1 class="text-2xl font-black tracking-tight">The {{ meta.name }} tour did not load</h1>
    <p class="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
      Its files could not be downloaded. Check your connection, then try again.
    </p>
    <button
      type="button"
      :disabled="retrying"
      class="mt-6 cursor-pointer rounded-md bg-zinc-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      @click="retry"
    >
      {{ retrying ? 'Trying…' : 'Try again' }}
    </button>
  </div>
  <AnatomyView
    v-else-if="language"
    :language="language"
    :variant="variant"
    @set-variant="setVariant"
  />
</template>
