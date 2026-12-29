<script setup lang="ts">
import { ArrowLeft, Github, Menu } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import BrandMark from './components/BrandMark.vue'
import DiscordMark from './components/DiscordMark.vue'
import { usePageScroll } from './composables/usePageScroll'
import { useSmoothScroll } from './composables/useSmoothScroll'
import { languageFor, languages } from './data'

const repoUrl = 'https://github.com/LunarWerxs/anatomyof'
const discordUrl = 'https://lunarwerx.com/discord/anatomyof'

const route = useRoute()
const selectedId = computed(() => languageFor(route.params.langId).id)

// Eased momentum scrolling for the main content area (softens the sticky cards).
const scrollEl = ref<HTMLElement | null>(null)
const contentEl = ref<HTMLElement | null>(null)
const { scrollTo } = useSmoothScroll(scrollEl, contentEl)
usePageScroll(scrollEl, scrollTo)

// Off-canvas drawer on mobile; static sidebar on md+.
const sidebarOpen = ref(false)
const isMobile = ref(false)
const menuButtonEl = ref<HTMLButtonElement | null>(null)
const sidebarRef = ref<{ focusDrawer: () => void } | null>(null)

function openSidebar() {
  sidebarOpen.value = true
  nextTick(() => sidebarRef.value?.focusDrawer())
}

function closeSidebar(restoreFocus = false) {
  sidebarOpen.value = false
  if (restoreFocus) nextTick(() => menuButtonEl.value?.focus())
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !sidebarOpen.value || !isMobile.value) return
  // One Escape closes one thing: a dialog opened from the drawer sits on top of it and goes first.
  // It listens on the window too, so the event alone cannot tell; ask whether one is open.
  const dialogOpen = document.querySelector('[data-dialog-content][data-state="open"]')
  if (event.defaultPrevented || dialogOpen) return
  event.preventDefault()
  closeSidebar(true)
}

let mdMq: MediaQueryList | null = null
function updateIsMobile() {
  if (mdMq) isMobile.value = !mdMq.matches
}

onMounted(() => {
  mdMq = window.matchMedia('(min-width: 768px)')
  updateIsMobile()
  mdMq.addEventListener('change', updateIsMobile)
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  mdMq?.removeEventListener('change', updateIsMobile)
  window.removeEventListener('keydown', onKeyDown)
})

// Close the drawer whenever the route changes (e.g. a language was picked).
watch(
  () => route.fullPath,
  () => {
    if (sidebarOpen.value) closeSidebar(isMobile.value)
  },
)
</script>

<template>
  <div
    class="flex h-dvh overflow-hidden bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100"
  >
    <!-- Mobile backdrop -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-40 bg-black/40 md:hidden"
      @click="closeSidebar(true)"
    />

    <AppSidebar
      ref="sidebarRef"
      :current="selectedId"
      :languages="languages"
      :inert="!sidebarOpen && isMobile"
      class="fixed inset-y-0 left-0 z-50 shadow-xl transition-transform duration-300 md:static md:z-auto md:translate-x-0 md:shadow-none"
      :class="
        sidebarOpen
          ? 'visible translate-x-0'
          : 'invisible -translate-x-full md:visible md:translate-x-0'
      "
      @close="closeSidebar(true)"
      @pick="closeSidebar(isMobile)"
    />

    <main class="flex min-w-0 flex-1 flex-col overflow-hidden" :inert="sidebarOpen && isMobile">
      <!-- Mobile top bar -->
      <div
        class="flex shrink-0 items-center gap-1.5 border-b border-zinc-200 bg-zinc-50 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 md:hidden dark:border-zinc-800 dark:bg-zinc-950"
      >
        <!-- The sidebar carries the same link, but it is a drawer here, so a
             phone would have no visible way back to the studio without this. -->
        <a
          href="https://lunarwerx.com/"
          aria-label="Back to LunarWerx Studios"
          title="Back to LunarWerx Studios"
          class="shrink-0 cursor-pointer rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <ArrowLeft class="size-5" />
        </a>
        <button
          ref="menuButtonEl"
          type="button"
          class="shrink-0 cursor-pointer rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label="Open menu"
          :aria-expanded="sidebarOpen"
          @click="openSidebar"
        >
          <Menu class="size-5" />
        </button>
        <BrandMark class="size-5 shrink-0 text-zinc-900 dark:text-zinc-100" />
        <span class="min-w-0 truncate text-sm font-extrabold tracking-tight">AnatomyOf</span>
        <span class="ms-auto flex shrink-0 items-center gap-1">
          <a
            :href="discordUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join the LunarWerx Discord"
            title="Join the LunarWerx Discord"
            class="hidden shrink-0 cursor-pointer rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-[#5865f2] min-[460px]:inline-flex dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-[#7d88ff]"
          >
            <DiscordMark class="size-5" />
          </a>
          <a
            :href="repoUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View source on GitHub"
            title="View source on GitHub"
            class="hidden shrink-0 cursor-pointer rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200 min-[460px]:inline-flex dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Github class="size-5" />
          </a>
          <span
            style="display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0"
            class="text-zinc-700 dark:text-zinc-200"
          >
            <lunarwerx-apps current="anatomyof" />
            <lunarwerx-signin />
          </span>
        </span>
      </div>

      <div ref="scrollEl" class="graph-paper slim-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div ref="contentEl" class="relative">
          <!-- Desktop: links in the top-right corner. Mobile has its own copies in the
               top bar above. They belong to the page and scroll away with it, because
               a fixed group covered the example toggle and the code on anything
               narrower than a wide desktop; only there, where nothing passes
               underneath, do they stay put.

               The Discord invite sits HERE, beside view-source, rather than as the
               floating corner badge the rest of the fleet carries. This app is a
               full-height two-pane reader with its own chrome, so a pill in the
               opposite corner would be a third floating thing competing with the
               sidebar and the code panel. Asked for this way (owner, 2026-08-21),
               and it is the right call: it inherits the app's own tokens and its
               light/dark treatment for free. -->
          <div
            class="absolute right-4 top-4 z-30 hidden items-center gap-2 md:flex min-[100rem]:fixed"
          >
            <a
              :href="discordUrl"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Join the LunarWerx Discord"
              title="Join the LunarWerx Discord"
              class="cursor-pointer rounded-lg border border-zinc-200 bg-white/70 p-2 text-zinc-500 shadow-sm backdrop-blur transition-colors hover:bg-zinc-100 hover:text-[#5865f2] dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-[#7d88ff]"
            >
              <DiscordMark class="size-5" />
            </a>
            <a
              :href="repoUrl"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View source on GitHub"
              title="View source on GitHub"
              class="cursor-pointer rounded-lg border border-zinc-200 bg-white/70 p-2 text-zinc-500 shadow-sm backdrop-blur transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <Github class="size-5" />
            </a>
            <span
              class="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-zinc-200 bg-white/70 px-1 text-zinc-700 shadow-sm backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-200"
            >
              <lunarwerx-apps current="anatomyof" />
              <lunarwerx-signin />
            </span>
          </div>
          <RouterView />
          <lunarwerx-footer
            name="AnatomyOf"
            version="1.0.0"
            repo="https://github.com/LunarWerxs/AnatomyOf"
            discord="https://lunarwerx.com/discord/anatomyof"
          />
        </div>
      </div>
    </main>
  </div>
</template>
