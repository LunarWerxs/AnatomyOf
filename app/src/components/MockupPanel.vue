<script setup lang="ts">
import { computed } from 'vue'
import { regionFromEvent } from '../lib/panel-region'
import type { AccentColor, ResolvedAnnotation } from '../lib/types'
import DashboardMockup from './mockups/DashboardMockup.vue'
import EmailMockup from './mockups/EmailMockup.vue'
import MobileAppMockup from './mockups/MobileAppMockup.vue'
import SettingsMockup from './mockups/SettingsMockup.vue'
import WebsiteMockup from './mockups/WebsiteMockup.vue'
import PanelWindow from './PanelWindow.vue'

const props = defineProps<{
  panelKey: string
  which: 'website' | 'settings' | 'mobileapp' | 'dashboard' | 'email'
  annotations: ResolvedAnnotation[]
  activeId: string | null
}>()

const emit = defineEmits<{
  hoverRegion: [id: string | null]
  openRegion: [id: string]
  rendered: []
}>()

const mockupComponent = computed(() => {
  if (props.which === 'settings') return SettingsMockup
  if (props.which === 'mobileapp') return MobileAppMockup
  if (props.which === 'dashboard') return DashboardMockup
  if (props.which === 'email') return EmailMockup
  return WebsiteMockup
})

/** The phone mockup renders centered on a plain stage. */
const isPhone = computed(() => props.which === 'mobileapp')

const url = computed(() => {
  if (props.which === 'settings') return 'app.example.com/settings'
  if (props.which === 'mobileapp') return 'Acme, iOS / Android'
  if (props.which === 'dashboard') return 'app.example.com/dashboard'
  if (props.which === 'email') return 'mail.example.com'
  return 'acme.example.com'
})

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
    collapse-label="Collapse mockup"
    green-title="Party mode 🎉"
    green-label="Toggle party mode"
  >
    <template #header>
      <div
        class="ms-3 flex-1 truncate rounded bg-white px-3 py-1 text-center font-mono text-[11px] text-zinc-500 dark:bg-zinc-700 dark:text-zinc-300"
      >
        {{ url }}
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
          :class="[
            isPhone ? 'flex justify-center bg-zinc-100 p-6 dark:bg-zinc-950' : 'p-3',
            party ? 'mockup-party' : '',
          ]"
          @mouseover="onOver"
          @mouseleave="emit('hoverRegion', null)"
          @click="onClick"
        >
          <component :is="mockupComponent" :active-id="activeId" :color-map="colorMap" />
        </div>
      </Transition>
    </template>
  </PanelWindow>
</template>
