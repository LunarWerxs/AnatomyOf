import { onBeforeUnmount, ref } from 'vue'

/** Copy text, and say so for two seconds. `copied` stays false when the browser refuses. */
export function useCopy() {
  const copied = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string): Promise<void> {
    clearTimeout(timer)
    try {
      await navigator.clipboard.writeText(text)
      copied.value = true
    } catch {
      copied.value = false
      return
    }
    timer = setTimeout(() => {
      copied.value = false
    }, 2000)
  }

  onBeforeUnmount(() => clearTimeout(timer))
  return { copied, copy }
}
