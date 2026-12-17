<script setup lang="ts">
import type { BundledLanguage, ThemedToken } from 'shiki'
import { shallowRef, watch } from 'vue'
import { CODE_THEME, getHighlighter } from '../lib/highlighter'
import { peekPrebuiltTokens, prebuiltTokens } from '../lib/prebuilt-tokens'

const props = defineProps<{
  text: string
  lang: string
}>()

// Shiki tokens for the fragment (single logical line). Rendered on a dark
// chip so the One-Dark colors read well in both light and dark page themes.
// Prebuilt tokens are checked first so opening a modal in the default dark
// theme needs zero Shiki chunk download or live tokenization.
const initial = peekPrebuiltTokens(props.lang, props.text)
const tokens = shallowRef<ThemedToken[] | null>(initial?.[0] ?? null)

watch(
  () => [props.text, props.lang] as const,
  async ([text, lang]) => {
    const sync = peekPrebuiltTokens(lang, text)
    if (sync) {
      tokens.value = sync[0] ?? null
      return
    }
    try {
      const prebuilt = await prebuiltTokens(lang, text)
      if (prebuilt) {
        if (text === props.text && lang === props.lang) tokens.value = prebuilt[0] ?? null
        return
      }
      const highlighter = await getHighlighter(lang, CODE_THEME)
      const result = highlighter.codeToTokens(text, {
        lang: lang as BundledLanguage,
        theme: CODE_THEME,
      })
      if (text === props.text && lang === props.lang) tokens.value = result.tokens[0] ?? null
    } catch {
      if (text === props.text && lang === props.lang) tokens.value = null
    }
  },
  { immediate: !initial },
)
</script>

<template>
  <code
    class="rounded bg-[#282c34] px-1.5 py-0.5 font-mono text-[0.85em] text-zinc-100 ring-1 ring-black/20 dark:ring-white/10"
  >
    <template v-if="tokens">
      <span v-for="(token, i) in tokens" :key="i" :style="{ color: token.color }">{{
        token.content
      }}</span>
    </template>
    <template v-else>{{ text }}</template>
  </code>
</template>
