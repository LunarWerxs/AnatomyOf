import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'

const PHONE = { width: 390, height: 844 }
const scroller = '.graph-paper'
const scrollTop = (page: Page) => page.locator(scroller).evaluate((el) => el.scrollTop)
/** Waits until the app has taken over the prerendered page; before that, clicks do nothing. */
const hydrated = (page: Page) =>
  page.waitForFunction(() => '__vue_app__' in (document.querySelector('#app') ?? {}))

let problems: string[]

test.beforeEach(async ({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(String(error)))
  page.on('console', (message) => {
    // A blocked request logs its own error; what matters is what the page says about itself.
    if (
      message.type() === 'error' &&
      !/Failed to load|ERR_|NetworkError|CORS/i.test(message.text())
    ) {
      problems.push(message.text())
    }
  })
  // Nothing leaves the machine: no analytics, no launcher script.
  await page.route(
    (url) => url.hostname !== 'localhost',
    (route) => {
      problems.push(
        ...(/studio\.|analytics\./.test(route.request().url()) ? ['sent analytics'] : []),
      )
      return route.abort()
    },
  )
})

test('pages hydrate without errors, in every kind of view', async ({ page }) => {
  for (const path of ['/', '/python/', '/csharp/verbose/', '/github/visual/', '/email/']) {
    await page.goto(path)
    await hydrated(page)
    await page.waitForTimeout(400)
    await expect(page.locator('h1')).toHaveCount(1)
  }
  expect(problems).toEqual([])
})

test('a page whose files fail to download stays readable and says so', async ({ page }) => {
  await page.route(/assets\/python-.*\.js/, (route) => route.abort())
  await page.goto('/python/')
  await expect(page.getByRole('status')).toContainText('did not load', { timeout: 15_000 })
  await expect(page.locator('h1')).toContainText('Python')
  await expect(page.locator('[data-code-line]').first()).toBeVisible()
})

test('a tour that fails to download shows an error, and recovers', async ({ page }) => {
  await page.goto('/python/')
  await hydrated(page)
  // Already reloaded once for this, so the page has to deal with it itself.
  await page.evaluate(() => sessionStorage.setItem('anatomyof:recovery-reload', String(Date.now())))
  await page.route(/assets\/rust-.*\.js/, (route) => route.fulfill({ status: 404 }))
  await page.getByRole('link', { name: /^Rust/ }).click()
  await expect(page.getByRole('alert')).toContainText('Rust tour did not load')
  await page.unroute(/assets\/rust-.*\.js/)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('h1')).toContainText('Rust file')
  await expect(page.locator('[data-code-line]').first()).toBeVisible()
})

test('an open tab recovers on its own when a deploy replaced its files', async ({ page }) => {
  await page.goto('/python/')
  await hydrated(page)
  let gone = true
  await page.route(/assets\/rust-.*\.js/, (route) =>
    gone ? route.fulfill({ status: 404 }) : route.continue(),
  )
  page.on('request', (request) => {
    if (request.isNavigationRequest()) gone = false
  })
  await page.getByRole('link', { name: /^Rust/ }).click()
  await expect(page.locator('h1')).toContainText('Rust file', { timeout: 15_000 })
  await expect(page).toHaveURL(/\/rust\/minimal/)
})

test('title, canonical and scroll position follow the reader', async ({ page }) => {
  // Short enough that even the small example can scroll.
  await page.setViewportSize({ width: 1280, height: 480 })
  await page.goto('/python/verbose/')
  await hydrated(page)
  await page.locator(scroller).evaluate((el) => {
    el.scrollTop = 500
  })
  await page.getByRole('link', { name: /^Rust/ }).click()
  await expect(page).toHaveTitle('Anatomy of a Rust file | AnatomyOf')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://anatomyof.lunarwerx.com/rust/',
  )
  await expect.poll(() => scrollTop(page)).toBe(0)
  await page.goBack()
  await expect(page).toHaveTitle('Anatomy of a Python file | AnatomyOf')
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(400)
  // Switching size on one tour is not a new page. (Waits out the restore, which holds for a moment;
  // clicked in the page, because Playwright would scroll the button into view first.)
  await page.waitForTimeout(1500)
  await page.locator(scroller).evaluate((el) => {
    el.scrollTop = 120
    const buttons = [...el.querySelectorAll<HTMLElement>('[aria-label="Example size"] button')]
    buttons.find((button) => button.textContent?.trim() === 'minimal')?.click()
  })
  await expect(page).toHaveURL(/python\/minimal/)
  await page.waitForTimeout(700)
  expect(await scrollTop(page)).toBe(120)
})

test('unknown addresses get a real 404 page with a way on', async ({ page }) => {
  const response = await page.goto('/pyhton/')
  expect(response?.status()).toBe(404)
  await page.getByRole('link', { name: 'Python', exact: true }).click()
  await expect(page.locator('h1')).toContainText('Python file')
})

test('old hash links still open the tour they name', async ({ page }) => {
  await page.goto('/#/rust/verbose')
  await expect(page.locator('h1')).toContainText('Rust file')
  await expect(page).toHaveURL(/\/rust\/verbose$/)
  await expect(page).toHaveTitle(/Rust file/)
})

test('search understands other names, and works from the keyboard', async ({ page }) => {
  await page.goto('/python/')
  await hydrated(page)
  const search = page.getByRole('textbox', { name: 'Search file types' })
  await search.fill('golang')
  await expect(page.locator('nav[aria-label="Languages and concepts"] a')).toHaveCount(1)
  await search.press('Enter')
  await expect(page).toHaveURL(/\/go\/minimal/)
  await search.press('Escape')
  await expect(search).toHaveValue('')
})

test('the selected tour is in view in the menu', async ({ page }) => {
  await page.goto('/nim/')
  await hydrated(page)
  await expect(page.locator('[aria-current=page]')).toBeInViewport()
})

test('one Escape closes one thing in the phone menu', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/python/')
  await hydrated(page)
  const menu = page.locator('[aria-label="Open menu"]')
  await menu.click()
  await expect(page.locator('main')).toHaveAttribute('inert', '')
  await page.getByRole('button', { name: 'Suggest one…' }).click()
  await page.getByRole('textbox', { name: 'Language or concept' }).fill('Elm')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).toBeFocused()
})

test('suggesting never loses the text or claims a message was sent', async ({ page }) => {
  await page.goto('/python/')
  await hydrated(page)
  await page.getByRole('button', { name: 'Suggest one…' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Write it in my email app' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Please enter a suggestion.')
  await dialog.getByRole('textbox').fill('Elm & TOML')
  await dialog.getByRole('button', { name: 'Write it in my email app' }).click()
  await expect(dialog.getByRole('status')).toContainText('lunarwerx@gmail.com')
  await expect(dialog.getByRole('textbox')).toHaveValue('Elm & TOML')
  await expect(dialog.getByRole('link', { name: 'Open an issue instead' })).toHaveAttribute(
    'href',
    /Elm%20%26%20TOML/,
  )
})

test('selecting code does not open a dialog, clicking a line does', async ({ page }) => {
  await page.goto('/python/')
  await hydrated(page)
  const line = page.locator('[data-code-line].cursor-pointer code').first()
  const box = await line.boundingBox()
  if (!box) throw new Error('no annotated line')
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + 2, y)
  await page.mouse.down()
  await page.mouse.move(box.x + Math.min(box.width - 2, 80), y, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(300)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Another line: a click inside the selection only clears it, as it does in any text.
  await page.locator('[data-code-line].cursor-pointer code').last().click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
})

test('focusing a callout traces it, and long code can be reached with the keyboard', async ({
  page,
}) => {
  await page.goto('/csharp/verbose/')
  await hydrated(page)
  const code = page.getByRole('region', { name: /^Code:/ })
  await code.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => code.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  const card = page.locator('[data-annotation-card]').last()
  await card.focus()
  await page.keyboard.press('Shift')
  await expect(card).toHaveClass(/ring-2/)
})

test('on touch, a second tap on the same line opens its dialog', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'Playwright cannot emulate a touch phone in Firefox')
  const context = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort(),
  )
  await page.goto('/python/')
  await hydrated(page)
  const line = page.locator('[data-code-line].cursor-pointer').first()
  await line.tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await line.tap()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await context.close()
})

for (const width of [320, 390, 768, 1024, 1280, 1440, 1600, 1920]) {
  test(`layout holds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/csharp/verbose/', '/github/visual/', '/ci/visual/', '/dashboard/']) {
      await page.goto(path)
      await hydrated(page)
      const found = await page.evaluate(() => {
        const main = document.querySelector('.graph-paper') as HTMLElement
        const labels = [...document.querySelectorAll('[data-code-panel] svg[viewBox] text')].map(
          (text) => {
            const svg = (text as SVGTextElement).ownerSVGElement as SVGSVGElement
            const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width
            return Number.parseFloat(getComputedStyle(text).fontSize) * scale
          },
        )
        return { sideways: main.scrollWidth - main.clientWidth, smallest: Math.min(99, ...labels) }
      })
      expect(found.sideways, `${path} scrolls sideways`).toBeLessThanOrEqual(1)
      expect(found.smallest, `${path} smallest diagram label`).toBeGreaterThanOrEqual(9)
    }
    // Nothing may float over the size switch while the page scrolls.
    await page.goto('/csharp/verbose/')
    await hydrated(page)
    for (const top of [0, 40, 80, 120, 160]) {
      const covered = await page.evaluate((y) => {
        const main = document.querySelector('.graph-paper') as HTMLElement
        main.scrollTop = y
        return [...main.querySelectorAll('[aria-label="Example size"] button')].filter((button) => {
          const box = button.getBoundingClientRect()
          const x = box.left + box.width / 2
          const middle = box.top + box.height / 2
          if (middle < main.getBoundingClientRect().top + 2) return false
          const hit = document.elementFromPoint(x, middle)
          return !hit || !button.contains(hit)
        }).length
      }, top)
      expect(covered, `switch covered at scroll ${top}`).toBe(0)
    }
  })
}

test('callouts are joined to the code where they stand beside it', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/python/')
  await hydrated(page)
  const lines = page.locator('svg.absolute.inset-0 path')
  await expect.poll(() => lines.count()).toBeGreaterThan(3)
  await page.setViewportSize(PHONE)
  await expect.poll(() => lines.count()).toBe(0)
})

test('the build says which commit it is and leaves no placeholder', async () => {
  const read = (file: string) => readFileSync(join(import.meta.dirname, '..', 'dist', file), 'utf8')
  expect(read('build.txt')).toMatch(/^([0-9a-f]{40}|unknown)\n$/)
  for (const file of ['index.html', 'index.md', 'llms.txt', 'llms-full.txt', 'pricing.md']) {
    expect(read(file), file).not.toMatch(/\{\{[A-Z]+\}\}/)
  }
})
