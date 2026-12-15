import { colors, type Colors } from './tokens'

// WCAG 2.2 relative luminance and contrast ratio, as in medical-web (src/app/globals.test.ts)
const luminance = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [lighter = 0, darker = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

// [foreground, background, minimum]: 4.5:1 for text, 3:1 for borders and the focus ring
const PAIRS: [keyof Colors, keyof Colors, number][] = [
  ['foreground', 'background', 4.5],
  ['foreground', 'surface', 4.5],
  ['mutedForeground', 'background', 4.5],
  ['mutedForeground', 'surface', 4.5],
  ['primary', 'background', 4.5],
  ['primary', 'surface', 4.5],
  ['primaryForeground', 'primary', 4.5],
  ['danger', 'surface', 4.5],
  ['dangerForeground', 'danger', 4.5],
  ['success', 'surface', 4.5],
  ['warning', 'surface', 4.5],
  ['input', 'background', 3],
  ['input', 'surface', 3],
  ['ring', 'background', 3],
  ['ring', 'surface', 3],
]

describe('color tokens', () => {
  describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
    it.each(PAIRS)('%s on %s has at least %s:1 contrast', (front, back, minimum) => {
      expect(contrast(colors[scheme][front], colors[scheme][back])).toBeGreaterThanOrEqual(minimum)
    })
  })
})
