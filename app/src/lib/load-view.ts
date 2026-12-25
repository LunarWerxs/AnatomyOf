import { loadLanguage } from '../data'
import { importChunk } from './chunk'
import type { LanguageDef } from './types'

export const loadMockupPanel = () => importChunk(() => import('../components/MockupPanel.vue'))

/**
 * Everything a tour needs before it can be shown: its definition and, for a concept drawn as a
 * mockup, the panel that draws it. One promise, so a file that will not download fails here, where
 * the page can say so, and never as a blank panel later.
 */
export async function loadView(id: string): Promise<LanguageDef> {
  const def = await importChunk(() => loadLanguage(id))
  if (def.mockup) await loadMockupPanel()
  return def
}
