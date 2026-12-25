<script setup lang="ts">
import { ChevronDown, ExternalLink } from 'lucide-vue-next'
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'
import { computed, defineAsyncComponent, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { buildAnatomy, buildMockupAnatomy, buildVisualAnatomy } from '../lib/anatomy'
import { loadMockupPanel } from '../lib/load-view'
import { titleColors } from '../lib/page-meta'
import { SITE_DATE } from '../lib/site-date'
import type { LanguageDef, ViewVariant } from '../lib/types'
import AnnotationCard from './AnnotationCard.vue'
import AnnotationDialog from './AnnotationDialog.vue'
import CodePanel from './CodePanel.vue'
import ConnectorLayer from './ConnectorLayer.vue'
import InlineText from './InlineText.vue'
import VisualPanel from './VisualPanel.vue'

// Only the five concept pages render a mockup, but the panel bundles all five
// of them, so it loads on demand instead of riding along on every language page.
const MockupPanel = defineAsyncComponent(loadMockupPanel)

const props = defineProps<{ language: LanguageDef; variant: ViewVariant }>()

const emit = defineEmits<{
  setVariant: [variant: ViewVariant]
}>()

const isMockup = computed(() => !!props.language.mockup)
const mockupKind = computed(() => props.language.mockup ?? 'website')
/** The third toggle button exists only for entries that describe a diagram. */
const hasVisual = computed(() => !!props.language.visual?.panels.length)
const isVisual = computed(() => hasVisual.value && props.variant === 'visual')
/** Code variants plus 'visual' where offered; drives the toggle and its indicator. */
const options = computed<ViewVariant[]>(() =>
  hasVisual.value ? ['minimal', 'verbose', 'visual'] : ['minimal', 'verbose'],
)
const resolved = computed(() => {
  if (props.language.mockup) return buildMockupAnatomy(props.language)
  if (isVisual.value) return buildVisualAnatomy(props.language)
  // 'visual' can only reach here when the entry has no diagram, so fall back.
  return buildAnatomy(props.language, props.variant === 'verbose' ? 'verbose' : 'minimal')
})
const panelKey = computed(() => `${props.language.id}:${props.variant}`)
const fileName = computed(() => `example${props.language.extensions[0]}`)
const titleNoun = computed(() => props.language.titleNoun ?? 'file')
// The link's icon sits in this same space (its negative margin), so it leaves no gap while hidden.
// Leading space baked in, a whitespace-only text node between </a> and the
// noun gets trimmed by Vue's template compiler, producing "Bashfile".
const nounSuffix = computed(() => (titleNoun.value ? ` ${titleNoun.value}` : ''))
const titleStyle = computed(() => {
  const { light, dark } = titleColors(props.language.accentHex)
  return { '--title-light': light, '--title-dark': dark }
})

/**
 * When the callouts stand beside the panel instead of under it. Code is readable at a laptop's
 * width (long lines scroll). A diagram is drawn 760px wide and its labels shrink with it, so it
 * keeps the whole page until there is room for both. Written out in full because Tailwind only
 * finds whole class names; ConnectorLayer needs no breakpoint, it looks at where the cards are.
 */
const columns = computed(() =>
  isVisual.value
    ? {
        grid: 'min-[100rem]:grid-cols-[minmax(12.5rem,1fr)_minmax(0,4fr)_minmax(12.5rem,1fr)] min-[100rem]:gap-x-10',
        panel: 'min-[100rem]:order-2',
        left: 'min-[100rem]:order-1',
        cards: 'min-[100rem]:sticky min-[100rem]:top-8 min-[100rem]:self-start min-[100rem]:pt-10',
      }
    : {
        grid: 'xl:grid-cols-[minmax(13rem,1fr)_minmax(0,3fr)_minmax(13rem,1fr)] xl:gap-x-12',
        panel: 'xl:order-2',
        left: 'xl:order-1',
        cards: 'xl:sticky xl:top-8 xl:self-start xl:pt-10',
      },
)

const hoveredId = ref<string | null>(null)
const dialogId = ref<string | null>(null)
const dialogAnnotation = computed(
  () => resolved.value.annotations.find((a) => a.id === dialogId.value) ?? null,
)

const leftAnnotations = computed(() =>
  resolved.value.annotations.filter((a) => a.column === 'left'),
)
const rightAnnotations = computed(() =>
  resolved.value.annotations.filter((a) => a.column === 'right'),
)

const gridEl = useTemplateRef('grid')
const layoutKey = ref(0)

watch(resolved, () => {
  hoveredId.value = null
  dialogId.value = null
})

function onCodeRendered() {
  layoutKey.value++
}

// On touch devices there is no hover, so a tap stands in for one: see onOpen.
const isTouch = ref(false)
const hoverNoneMq = typeof window !== 'undefined' ? window.matchMedia('(hover: none)') : null
if (hoverNoneMq) {
  isTouch.value = hoverNoneMq.matches
  const onChange = (e: MediaQueryListEvent) => {
    isTouch.value = e.matches
  }
  hoverNoneMq.addEventListener('change', onChange)
  onBeforeUnmount(() => hoverNoneMq.removeEventListener('change', onChange))
}

// Hover-driven highlight from the code/mockup panel. Ignored on touch: there is
// no real hover there, and the synthetic mouseenter/mouseleave that a browser
// fires around a tap (especially the mouseleave emitted while scrolling) would
// otherwise clear a pinned descriptor. Keeping this pointer-only makes the pin
// sticky. On touch, hoveredId is changed solely by explicit taps below.
function onPartHover(id: string | null) {
  if (!isTouch.value) hoveredId.value = id
}

function onCardEnter(id: string) {
  if (!isTouch.value) hoveredId.value = id
}
function onCardLeave() {
  if (!isTouch.value) hoveredId.value = null
}
// On touch the first tap pins and a second tap on the same thing, card or code,
// opens the modal. Pointer devices open it directly.
function onOpen(id: string) {
  if (!isTouch.value || hoveredId.value === id) dialogId.value = id
  else hoveredId.value = id
}

/**
 * The toggle also emits on deselect (undefined) and on re-clicking the active
 * option, so filter to a real change. Validate against `options` rather than a
 * hard-coded list: that is the single source of truth for what this page
 * offers, and it cannot drift when a new view is added.
 */
function setVariant(value: unknown) {
  const next = options.value.find((option) => option === value)
  if (next && next !== props.variant) emit('setVariant', next)
}
</script>

<template>
  <div class="mx-auto max-w-350 p-4 md:px-8 md:pt-14 md:pb-10">
    <Transition name="title-swap" mode="out-in" :duration="260">
      <h1
        :key="language.id"
        class="text-center text-3xl font-black uppercase tracking-tight text-zinc-900 md:text-5xl dark:text-zinc-50"
      >
        Anatomy of {{ language.article }}
        <a
          :href="language.officialUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="group text-(color:--title-light) underline decoration-transparent decoration-4 underline-offset-8 transition-colors hover:decoration-current dark:text-(color:--title-dark)"
          :style="titleStyle"
          >{{ language.titleWord
          }}<ExternalLink
            class="-me-3.5 mb-5 ms-0.5 inline size-3 opacity-0 transition-opacity group-hover:opacity-70" /></a
        >{{ nounSuffix }}
      </h1>
    </Transition>
    <div v-if="!isMockup" class="mt-4 flex justify-center md:mt-8">
      <ToggleGroupRoot
        :model-value="variant"
        type="single"
        class="relative flex rounded-lg border border-zinc-200 bg-white p-0.5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
        :class="options.length === 3 ? 'w-72' : 'w-48'"
        aria-label="Example size"
        @update:model-value="setVariant"
      >
        <!-- Sliding indicator. Width and travel are derived from the option
             count, so adding 'visual' does not need a second hard-coded case. -->
        <span
          class="absolute inset-y-0.5 left-0.5 rounded-md bg-zinc-900 shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-zinc-100"
          :style="{
            width: `calc(${100 / options.length}% - 0.125rem)`,
            transform: `translateX(${options.indexOf(variant) * 100}%)`,
          }"
          aria-hidden="true"
        />
        <ToggleGroupItem
          v-for="option in options"
          :key="option"
          :value="option"
          class="relative z-10 flex-1 cursor-pointer rounded-md px-4 py-1.5 text-center text-xs font-semibold capitalize transition-colors duration-200 data-[state=off]:text-zinc-500 data-[state=on]:text-white dark:data-[state=off]:text-zinc-400 dark:data-[state=on]:text-zinc-900"
        >
          {{ option }}
        </ToggleGroupItem>
      </ToggleGroupRoot>
    </div>

    <div ref="grid" class="relative mt-5 md:mt-10">
      <ConnectorLayer
        :container="gridEl"
        :annotations="resolved.annotations"
        :active-id="hoveredId"
        :layout-key="layoutKey"
        :anchor-mode="isMockup || isVisual ? 'region' : 'code'"
      />

      <div class="relative z-10 grid grid-cols-1 items-start gap-5" :class="columns.grid">
        <TransitionGroup
          tag="div"
          name="cards-left"
          :duration="{ enter: 900, leave: 200 }"
          class="relative order-2 flex flex-col gap-3"
          :class="[columns.left, columns.cards]"
        >
          <AnnotationCard
            v-for="(annotation, i) in leftAnnotations"
            :key="`${language.id}:${annotation.id}`"
            :annotation="annotation"
            :active="hoveredId === annotation.id"
            :style="{ '--stagger': i }"
            @enter="onCardEnter(annotation.id)"
            @leave="onCardLeave"
            @open="onOpen(annotation.id)"
          />
        </TransitionGroup>

        <div class="order-1 min-w-0" :class="columns.panel">
          <MockupPanel
            v-if="isMockup"
            :panel-key="panelKey"
            :which="mockupKind"
            :annotations="resolved.annotations"
            :active-id="hoveredId"
            @hover-region="onPartHover"
            @open-region="onOpen"
            @rendered="onCodeRendered"
          />
          <VisualPanel
            v-else-if="isVisual && language.visual"
            :panel-key="panelKey"
            :visual="language.visual"
            :annotations="resolved.annotations"
            :active-id="hoveredId"
            @hover-region="onPartHover"
            @open-region="onOpen"
            @rendered="onCodeRendered"
          />
          <CodePanel
            v-else
            :panel-key="panelKey"
            :morph-group="language.id"
            :file-name="fileName"
            :shiki-lang="language.shikiLang"
            :code="resolved.code"
            :annotations="resolved.annotations"
            :active-id="hoveredId"
            @hover-line="onPartHover"
            @open-line="onOpen"
            @rendered="onCodeRendered"
          />
        </div>

        <TransitionGroup
          tag="div"
          name="cards-right"
          :duration="{ enter: 900, leave: 200 }"
          class="relative order-3 flex flex-col gap-3"
          :class="columns.cards"
        >
          <AnnotationCard
            v-for="(annotation, i) in rightAnnotations"
            :key="`${language.id}:${annotation.id}`"
            :annotation="annotation"
            :active="hoveredId === annotation.id"
            :style="{ '--stagger': i }"
            @enter="onCardEnter(annotation.id)"
            @leave="onCardLeave"
            @open="onOpen(annotation.id)"
          />
        </TransitionGroup>
      </div>
    </div>

    <Transition name="fade-swap" mode="out-in" :duration="260">
      <div
        :key="language.id"
        class="mx-auto mt-6 max-w-3xl rounded-lg border-2 border-slate-300 bg-slate-100/90 px-5 py-3 text-center text-sm text-slate-700 shadow-sm md:mt-10 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300"
      >
        <InlineText :text="language.note" />
      </div>
    </Transition>

    <!-- Plain text and real links under the tour: what the site is, and crawlable routes to
         more tours. Static, so it hydrates as written. -->
    <details
      id="about"
      class="group mx-auto mt-10 max-w-3xl text-center text-xs leading-relaxed text-zinc-500 dark:text-zinc-400"
    >
      <summary
        class="mx-auto flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md px-3 py-2 transition-colors hover:text-zinc-800 dark:hover:text-zinc-100 [&::-webkit-details-marker]:hidden"
      >
        <h2 class="font-medium">About AnatomyOf</h2>
        <ChevronDown
          class="size-3.5 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <p class="mt-3">
        AnatomyOf is a free, MIT-licensed set of interactive, annotated tours of source files, one
        language at a time, built by LunarWerx. Color-coded callouts are wired to the exact lines
        they describe, for developers meeting a new language or refreshing a familiar one. Concept
        tours apply the same idea to a website, a settings screen, an email and a CI pipeline.
      </p>
      <blockquote
        class="mt-4 rounded-lg border border-zinc-200 bg-white/70 px-4 py-3 text-left text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300"
      >
        <p>
          "Syntax documentation tells you what a keyword means in isolation. AnatomyOf wires every
          callout directly to the lines of a working file so you can see how imports, types, and
          control flow fit together."
        </p>
        <footer class="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <cite class="font-medium not-italic">LunarWerx engineering note</cite>
        </footer>
      </blockquote>
      <div class="mt-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table class="w-full border-collapse text-left text-xs">
          <thead class="bg-zinc-100/80 text-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-300">
            <tr>
              <th scope="col" class="px-3 py-2 font-semibold">Tool</th>
              <th scope="col" class="px-3 py-2 font-semibold">Primary format</th>
              <th scope="col" class="px-3 py-2 font-semibold">Interactive callouts</th>
              <th scope="col" class="px-3 py-2 font-semibold">Account</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr>
              <th scope="row" class="px-3 py-2 font-semibold text-zinc-800 dark:text-zinc-100">
                AnatomyOf
              </th>
              <td class="px-3 py-2">Guided visual code tour</td>
              <td class="px-3 py-2">Yes, hover-to-trace and modal writeups</td>
              <td class="px-3 py-2">No</td>
            </tr>
            <tr>
              <th scope="row" class="px-3 py-2 font-medium text-zinc-700 dark:text-zinc-200">
                Learn X in Y Minutes
              </th>
              <td class="px-3 py-2">Scrollable commented file</td>
              <td class="px-3 py-2">No</td>
              <td class="px-3 py-2">No</td>
            </tr>
            <tr>
              <th scope="row" class="px-3 py-2 font-medium text-zinc-700 dark:text-zinc-200">
                Rosetta Code
              </th>
              <td class="px-3 py-2">Cross-language task snippets</td>
              <td class="px-3 py-2">No</td>
              <td class="px-3 py-2">No</td>
            </tr>
            <tr>
              <th scope="row" class="px-3 py-2 font-medium text-zinc-700 dark:text-zinc-200">
                Local IDE
              </th>
              <td class="px-3 py-2">Editor for your own codebase</td>
              <td class="px-3 py-2">Syntax and definitions, not tours</td>
              <td class="px-3 py-2">No</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 underline">
        <a href="/python/">Python</a>
        <a href="/javascript/">JavaScript</a>
        <a href="/typescript/">TypeScript</a>
        <a href="/rust/">Rust</a>
        <a href="/contact.html">Contact</a>
        <a href="/index.md">Markdown</a>
      </p>
      <p class="mt-2">
        Last updated: <time :datetime="SITE_DATE">{{ SITE_DATE }}</time>
      </p>
    </details>

    <AnnotationDialog
      :annotation="dialogAnnotation"
      :shiki-lang="language.shikiLang"
      @close="dialogId = null"
    />
  </div>
</template>
