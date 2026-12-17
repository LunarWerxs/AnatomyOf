<script setup lang="ts">
import { onBeforeUnmount } from 'vue'

withDefaults(
  defineProps<{
    collapseLabel: string
    greenTitle: string
    greenLabel: string
    windowClass?: string
    windowStyle?: Record<string, string>
    headerClass?: string
    /** Fixed/animated height for the body container (CodePanel); omit for auto 0fr/1fr grid collapse. */
    bodyHeight?: string
  }>(),
  {
    windowClass:
      'bg-white ring-1 ring-black/10 dark:bg-zinc-900 dark:shadow-black/60 dark:ring-white/10',
    windowStyle: undefined,
    headerClass: 'border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800',
    bodyHeight: undefined,
  },
)

const collapsed = defineModel<boolean>('collapsed', { default: false })
const shaking = defineModel<boolean>('shaking', { default: false })
const party = defineModel<boolean>('party', { default: false })

const emit = defineEmits<{
  green: []
}>()

let shakeTimer: ReturnType<typeof setTimeout> | undefined

function nudge() {
  shaking.value = true
  clearTimeout(shakeTimer)
  shakeTimer = setTimeout(() => {
    shaking.value = false
  }, 450)
}

function toggleCollapsed() {
  collapsed.value = !collapsed.value
}

function onGreen() {
  party.value = !party.value
  emit('green')
}

onBeforeUnmount(() => {
  clearTimeout(shakeTimer)
})
</script>

<template>
  <div
    data-code-panel
    class="overflow-hidden rounded-xl shadow-2xl"
    :class="[windowClass, shaking ? 'code-shake' : '']"
    :style="windowStyle"
  >
    <div class="flex items-center gap-2 border-b px-4 py-2.5" :class="headerClass">
      <button
        type="button"
        class="size-3 cursor-pointer rounded-full bg-[#ff5f57] transition-transform hover:scale-110"
        title="Don’t close me"
        aria-label="Nudge"
        @click="nudge"
      />
      <button
        type="button"
        class="size-3 cursor-pointer rounded-full bg-[#febc2e] transition-transform hover:scale-110"
        title="Minimise"
        :aria-label="collapseLabel"
        @click="toggleCollapsed"
      />
      <button
        type="button"
        class="size-3 cursor-pointer rounded-full bg-[#28c840] transition-transform hover:scale-110"
        :title="greenTitle"
        :aria-label="greenLabel"
        @click="onGreen"
      />
      <slot name="header" />
    </div>

    <div v-if="bodyHeight !== undefined" class="no-scrollbar overflow-x-auto">
      <div
        class="transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :style="{ height: collapsed ? '0px' : bodyHeight }"
      >
        <slot :party="party" />
      </div>
    </div>
    <div
      v-else
      class="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      :style="{ gridTemplateRows: collapsed ? '0fr' : '1fr' }"
    >
      <div class="overflow-hidden">
        <slot :party="party" />
      </div>
    </div>
  </div>
</template>
