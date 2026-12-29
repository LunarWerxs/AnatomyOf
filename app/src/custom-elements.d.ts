import type { DefineComponent } from 'vue'

declare module 'vue' {
  export interface GlobalComponents {
    'lunarwerx-apps': DefineComponent<{ current?: string; theme?: 'dark' | 'light' }>
    'lunarwerx-signin': DefineComponent<{ theme?: 'dark' | 'light'; url?: string }>
    'lunarwerx-footer': DefineComponent<{
      name?: string
      version?: string
      repo?: string
      privacy?: string
      terms?: string
      discord?: string
      theme?: 'dark' | 'light'
    }>
  }
}
