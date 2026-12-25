<script setup lang="ts">
import { computed } from 'vue'
import { splitInline } from '../lib/inline'
import CodeChip from './CodeChip.vue'

/**
 * Tour prose: `code`, **bold** and *italic*, the only markup the data files use.
 *
 * With `lang`, inline code is a syntax-highlighted chip, as in the detail dialog. Without it,
 * code only gets a tint, so a page full of callout cards never asks for a highlighter.
 */
const props = defineProps<{ text: string; lang?: string }>()

const segments = computed(() => splitInline(props.text))
</script>

<template>
  <template v-for="(seg, i) in segments" :key="i">
    <CodeChip v-if="seg.kind === 'code' && lang" :text="seg.text" :lang="lang" />
    <code
      v-else-if="seg.kind === 'code'"
      class="rounded bg-black/10 px-1 py-0.5 font-mono text-[0.9em] normal-case dark:bg-white/10"
      >{{ seg.text }}</code
    >
    <strong v-else-if="seg.kind === 'bold'" class="font-semibold">{{ seg.text }}</strong>
    <em v-else-if="seg.kind === 'italic'">{{ seg.text }}</em>
    <template v-else>{{ seg.text }}</template>
  </template>
</template>
