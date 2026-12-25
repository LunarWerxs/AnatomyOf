<script setup lang="ts">
/**
 * The Visual variant's panel. Picks a component per template and delegates
 * hover/click from any `[data-region]` inside it, exactly as MockupPanel does,
 * so the callout cards and connector lines need no special case for diagrams.
 */
import { computed } from 'vue'
import { regionFromEvent } from '../lib/panel-region'
import type { AccentColor, ResolvedAnnotation, VisualDef } from '../lib/types'
import PanelWindow from './PanelWindow.vue'
import GraphDiagram from './visual/GraphDiagram.vue'
import TimelineDiagram from './visual/TimelineDiagram.vue'
import TopologyDiagram from './visual/TopologyDiagram.vue'

const props = defineProps<{
  panelKey: string
  visual: VisualDef
  annotations: ResolvedAnnotation[]
  activeId: string | null
}>()

const emit = defineEmits<{
  hoverRegion: [id: string | null]
  openRegion: [id: string]
  rendered: []
}>()

const TEMPLATES = {
  topology: TopologyDiagram,
  graph: GraphDiagram,
  timeline: TimelineDiagram,
} as const

const colorMap = computed<Record<string, AccentColor>>(() =>
  Object.fromEntries(props.annotations.map((a) => [a.id, a.color])),
)

function onOver(event: MouseEvent) {
  const id = regionFromEvent(event)
  if (id) emit('hoverRegion', id)
}

function onClick(event: MouseEvent) {
  const id = regionFromEvent(event)
  if (id) emit('openRegion', id)
}
</script>

<template>
  <PanelWindow
    collapse-label="Collapse diagram"
    green-title="Party mode 🎉"
    green-label="Toggle party mode"
  >
    <template #header>
      <div
        class="ms-3 flex-1 truncate rounded bg-white px-3 py-1 text-center font-mono text-[11px] text-zinc-500 dark:bg-zinc-700 dark:text-zinc-300"
      >
        diagram
      </div>
    </template>

    <template #default="{ party }">
      <!-- `appear` through v-bind so the SSR compiler does not hide the prerendered panel in
           a <template> until hydration (see CodePanel). -->
      <Transition
        name="code-swap"
        mode="out-in"
        :duration="{ enter: 360, leave: 160 }"
        v-bind="{ appear: true }"
        @after-enter="emit('rendered')"
        @after-appear="emit('rendered')"
      >
        <div
          :key="panelKey"
          class="flex flex-col gap-5 p-4"
          :class="party ? 'mockup-party' : ''"
          @mouseover="onOver"
          @mouseleave="emit('hoverRegion', null)"
          @click="onClick"
        >
          <section v-for="(panel, i) in visual.panels" :key="`${panel.template}-${i}`">
            <h3
              v-if="panel.caption"
              class="mb-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-zinc-500 dark:text-zinc-400"
            >
              {{ panel.caption }}
            </h3>
            <!-- Labels are drawn at 9.5px and up, so a diagram never shrinks below its own size;
                 on a narrow screen it scrolls sideways instead. -->
            <div
              class="slim-scrollbar overflow-x-auto pb-1 [--sb-thumb:var(--color-zinc-400)] focus-visible:outline-2 focus-visible:outline-sky-500 dark:[--sb-thumb:var(--color-zinc-500)]"
              role="region"
              :aria-label="panel.caption ?? 'Diagram'"
              tabindex="0"
            >
              <component
                :is="TEMPLATES[panel.template]"
                class="min-w-190"
                :panel="panel as never"
                :active-id="activeId"
                :color-map="colorMap"
              />
            </div>
          </section>
        </div>
      </Transition>
    </template>
  </PanelWindow>
</template>
