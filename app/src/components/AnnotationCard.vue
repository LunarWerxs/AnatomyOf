<script setup lang="ts">
import { computed } from 'vue'
import { accentStyles } from '../lib/accents'
import { splitInline } from '../lib/inline'
import type { ResolvedAnnotation } from '../lib/types'

const props = defineProps<{
  annotation: ResolvedAnnotation
  active: boolean
}>()

const emit = defineEmits<{
  enter: []
  leave: []
  open: []
}>()

const style = computed(() => accentStyles[props.annotation.color])
const titleSegments = computed(() => splitInline(props.annotation.title))
const bodySegments = computed(() => splitInline(props.annotation.body))
</script>

<template>
  <button
    type="button"
    :data-annotation-card="annotation.id"
    class="w-full cursor-pointer rounded-lg border-2 px-3 py-2 text-start text-[13px] leading-snug shadow-sm transition-[color,background-color,border-color,box-shadow,transform] duration-100"
    :class="[
      style.card,
      active
        ? `${style.ring} -translate-y-px shadow-md ring-2 ring-offset-1 ring-offset-white dark:ring-offset-zinc-950`
        : 'hover:shadow-md',
    ]"
    @mouseenter="emit('enter')"
    @mouseleave="emit('leave')"
    @click="emit('open')"
  >
    <!-- On mobile the card shows just the title; the body (and its colon) are
         hidden to keep the stacked list compact. The full body is in the modal. -->
    <span class="font-bold uppercase tracking-wide">
      <template v-for="(seg, i) in titleSegments" :key="i">
        <code
          v-if="seg.kind === 'code'"
          class="rounded bg-black/10 px-1 py-0.5 font-mono text-[0.9em] font-semibold normal-case dark:bg-white/10"
          >{{ seg.text }}</code
        >
        <strong v-else-if="seg.kind === 'bold'">{{ seg.text }}</strong>
        <em v-else-if="seg.kind === 'italic'">{{ seg.text }}</em>
        <template v-else>{{ seg.text }}</template>
      </template>
      <span class="hidden md:inline">:</span>
    </span>
    <span class="ms-1 hidden opacity-85 md:inline">
      <template v-for="(seg, i) in bodySegments" :key="i">
        <code
          v-if="seg.kind === 'code'"
          class="rounded bg-black/10 px-1 py-0.5 font-mono text-[0.9em] dark:bg-white/10"
          >{{ seg.text }}</code
        >
        <strong v-else-if="seg.kind === 'bold'" class="font-semibold">{{ seg.text }}</strong>
        <em v-else-if="seg.kind === 'italic'">{{ seg.text }}</em>
        <template v-else>{{ seg.text }}</template>
      </template>
    </span>
  </button>
</template>
