// The color tokens of medical-web (src/app/globals.css), with the same names and values, so both
// apps look like one product. Components use these names, never raw colors, so a new theme only
// changes this file. tokens.test.ts checks the contrast of every pair a component uses
export const colors = {
  light: {
    background: '#f8fafc',
    surface: '#ffffff',
    foreground: '#0f172a',
    mutedForeground: '#475569',
    // Decorative lines (cards, dividers). Form controls use input
    border: '#e2e8f0',
    input: '#64748b',
    primary: '#0f766e',
    primaryForeground: '#ffffff',
    danger: '#b91c1c',
    dangerForeground: '#ffffff',
    success: '#15803d',
    warning: '#a16207',
    ring: '#0f766e',
    // Behind a dialog, dimming the screen it covers: black at 50%, as medical-web's dialogs
    backdrop: 'rgba(0, 0, 0, 0.5)',
  },
  dark: {
    background: '#0b1120',
    surface: '#131c31',
    foreground: '#e2e8f0',
    mutedForeground: '#94a3b8',
    border: '#1e293b',
    input: '#7c8ba1',
    primary: '#2dd4bf',
    primaryForeground: '#042f2e',
    danger: '#f87171',
    dangerForeground: '#450a0a',
    success: '#4ade80',
    warning: '#facc15',
    ring: '#2dd4bf',
    backdrop: 'rgba(0, 0, 0, 0.6)',
  },
} as const

export type ColorScheme = keyof typeof colors
export type Colors = { [Name in keyof (typeof colors)['light']]: string }

// Spacing, in density-independent pixels, as Tailwind's scale in medical-web (4 = 16)
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32 } as const

export const radius = { md: 6, full: 9999 } as const

// The smallest touch target: 48 on Android and 44 on iOS are the platforms' guidelines; 48
// covers both, and is well above the 24 of WCAG 2.2
export const MIN_TOUCH_SIZE = 48
