import type { DefineComponent } from 'vue'

declare module 'vue' {
  export interface GlobalComponents {
    'lunarwerx-apps': DefineComponent<{ current?: string; theme?: 'dark' | 'light' }>
  }
}
