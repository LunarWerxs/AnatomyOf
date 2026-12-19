/// <reference types="bun" />
import { describe, expect, it } from 'bun:test'
import AppRaw from '../App.vue?raw'
import AnnotationCardRaw from '../components/AnnotationCard.vue?raw'
import AppSidebarRaw from '../components/AppSidebar.vue?raw'
import CodeChipRaw from '../components/CodeChip.vue?raw'
import { regionFromEvent } from './panel-region'

describe('regionFromEvent (F-11)', () => {
  it('reads data-region from the target when target supports closest()', () => {
    const fakeRegion = { getAttribute: (name: string) => (name === 'data-region' ? 'loop' : null) }
    const event = {
      target: {
        closest: (selector: string) => (selector === '[data-region]' ? fakeRegion : null),
      },
    } as unknown as Event

    expect(regionFromEvent(event)).toBe('loop')
  })

  it('falls back to target.parentElement.closest() for text nodes without closest()', () => {
    const fakeRegion = {
      getAttribute: (name: string) => (name === 'data-region' ? 'imports' : null),
    }
    const event = {
      target: {
        parentElement: {
          closest: (selector: string) => (selector === '[data-region]' ? fakeRegion : null),
        },
      },
    } as unknown as Event

    expect(regionFromEvent(event)).toBe('imports')
  })

  it('returns null when target is null or no [data-region] ancestor matches', () => {
    expect(regionFromEvent({ target: null } as unknown as Event)).toBeNull()
    expect(
      regionFromEvent({
        target: { closest: () => null },
      } as unknown as Event),
    ).toBeNull()
  })
})

describe('SFC accessibility and performance contracts', () => {
  it('AppSidebar.vue uses semantic <nav> + <RouterLink> + aria-current without TabsRoot (F-07, F-08)', () => {
    expect(AppSidebarRaw).toContain('<nav aria-label="Languages and concepts">')
    expect(AppSidebarRaw).toContain('<RouterLink')
    expect(AppSidebarRaw).toContain(':aria-current="lang.id === model ? \'page\' : undefined"')
    expect(AppSidebarRaw).toContain('aria-label="Close menu"')
    expect(AppSidebarRaw).not.toContain('TabsRoot')
    expect(AppSidebarRaw).not.toContain('TabsList')
    expect(AppSidebarRaw).not.toContain('TabsTrigger')
  })

  it('App.vue binds :inert on closed mobile sidebar and handles Escape (F-07)', () => {
    expect(AppRaw).toContain(':inert="!sidebarOpen && isMobile"')
    expect(AppRaw).toContain("event.key === 'Escape'")
    expect(AppRaw).toContain('closeSidebar(true)')
  })

  it('CodeChip.vue checks prebuiltTokens before live Shiki highlighting (F-09)', () => {
    expect(CodeChipRaw).toContain('peekPrebuiltTokens(')
    expect(CodeChipRaw).toContain('await prebuiltTokens(')
  })

  it('AnnotationCard.vue renders inline segments via splitInline without <CodeChip> (F-04)', () => {
    expect(AnnotationCardRaw).toContain('splitInline(')
    expect(AnnotationCardRaw).not.toContain('<CodeChip')
  })
})
