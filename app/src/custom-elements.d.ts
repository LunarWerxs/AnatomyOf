import type { DefineComponent } from 'vue'

declare module 'vue' {
  export interface GlobalComponents {
    'lunarwerx-apps': DefineComponent<{ current?: string; theme?: 'dark' | 'light' }>
    'lunarwerx-signin': DefineComponent<{
      href?: string
      label?: string
      'signed-in-label'?: string
      theme?: 'dark' | 'light'
    }>
  }
}
