/**
 * WCAG contrast, and the smallest colour change that reaches a wanted ratio.
 *
 * Used where one hand-picked colour has to be read on a background it was not picked for: a
 * language's brand colour in the page title, and Shiki theme colours on the code panel.
 */

type Rgb = [number, number, number]

function parseHex(hex: string): Rgb | null {
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)?.[1]
  if (!digits) return null
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as Rgb
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** WCAG contrast ratio of two hex colours, or null when either is not a plain hex colour. */
export function contrast(a: string, b: string): number | null {
  const [x, y] = [parseHex(a), parseHex(b)]
  return x && y ? ratio(x, y) : null
}

/**
 * `color` unchanged when it already reaches `min` against `background`; otherwise the first step
 * towards white (on a dark background) or black (on a light one) that does, so the hue stays as
 * close to the original as the background allows. Anything but a plain hex colour is returned as is.
 */
export function readableOn(color: string, background: string, min: number): string {
  const fg = parseHex(color)
  const bg = parseHex(background)
  if (!fg || !bg || ratio(fg, bg) >= min) return color
  const target = luminance(bg) < 0.18 ? 255 : 0
  for (let step = 1; step <= 50; step++) {
    const mixed = fg.map((c) => Math.round(c + (target - c) * (step / 50))) as Rgb
    if (ratio(mixed, bg) >= min) return toHex(mixed)
  }
  return color
}
