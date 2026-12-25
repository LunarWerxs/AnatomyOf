<script setup lang="ts">
import { X } from 'lucide-vue-next'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { ref, watch } from 'vue'
import { useCopy } from '../composables/useCopy'
import { SUGGEST_DEST_EMAIL, suggestionIssueUrl, suggestionMailto } from '../lib/suggest'

const open = defineModel<boolean>('open', { required: true })

const suggestion = ref('')
/** The email app was asked to open. Whether it did, or the message was sent, no page can know. */
const handedOff = ref(false)
const error = ref('')
const { copied, copy } = useCopy()

// A half-written suggestion survives closing the dialog; a handed-off one starts over.
watch(open, (isOpen) => {
  if (!isOpen) return
  if (handedOff.value) suggestion.value = ''
  handedOff.value = false
  error.value = ''
})

function submit() {
  if (!suggestion.value.trim()) {
    error.value = 'Please enter a suggestion.'
    return
  }
  error.value = ''
  window.location.href = suggestionMailto(suggestion.value)
  handedOff.value = true
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay data-dialog-overlay class="fixed inset-0 z-50 bg-black/25 dark:bg-black/40" />
      <DialogContent
        data-dialog-content
        class="slim-scrollbar fixed inset-0 z-50 m-auto h-fit max-h-[85vh] w-[min(92vw,440px)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-2xl md:left-60 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <DialogTitle class="pe-8 text-base font-extrabold text-zinc-900 dark:text-zinc-100">
          Suggest a language or concept
        </DialogTitle>
        <DialogDescription class="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Want to see a language, file type, or concept dissected? Let us know.
        </DialogDescription>

        <form class="mt-4 flex flex-col gap-3" novalidate @submit.prevent="submit">
          <label class="flex flex-col gap-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            Language or concept
            <input
              v-model="suggestion"
              type="text"
              placeholder="e.g. Elm, TOML, a REST request…"
              :aria-invalid="!!error"
              aria-describedby="suggest-error"
              class="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-800 focus:border-sky-500 focus:outline-none dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </label>
          <p
            id="suggest-error"
            role="alert"
            class="text-xs font-medium text-red-600 empty:hidden dark:text-red-400"
            v-text="error"
          />
          <button
            type="submit"
            class="mt-1 cursor-pointer rounded-md bg-zinc-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Write it in my email app
          </button>
        </form>

        <div
          role="status"
          class="mt-4 border-t border-zinc-200 pt-3 text-sm text-zinc-600 empty:hidden dark:border-zinc-700 dark:text-zinc-300"
        >
          <template v-if="handedOff">
            <p>
              Your email app should now have a message ready to send. If nothing opened, write to
            </p>
            <p class="mt-2 flex flex-wrap items-center gap-2">
              <span class="font-mono text-[13px] select-all">{{ SUGGEST_DEST_EMAIL }}</span>
              <button
                type="button"
                class="cursor-pointer rounded-md border border-zinc-300 px-2 py-0.5 text-xs font-semibold transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
                @click="copy(SUGGEST_DEST_EMAIL)"
              >
                {{ copied ? 'Copied' : 'Copy address' }}
              </button>
            </p>
          </template>
        </div>
        <p class="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
          Prefer GitHub?
          <a
            :href="suggestionIssueUrl(suggestion)"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-sky-700 underline dark:text-sky-400"
            >Open an issue instead</a
          >
        </p>

        <DialogClose
          class="absolute right-3 top-3 cursor-pointer rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Close"
        >
          <X class="size-4" />
        </DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
