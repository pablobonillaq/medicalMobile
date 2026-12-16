import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import { colors, type Colors, type ColorScheme } from './tokens'

// As in medical-web: the person's choice, or the system's
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

type Theme = {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
  // The scheme in use: the one chosen, or the system's
  scheme: ColorScheme
  colors: Colors
}

const ThemeContext = createContext<Theme | null>(null)

type ThemeProviderProps = {
  children: ReactNode
  initialPreference?: ThemePreference
  // Called with each new choice, to keep it (App saves it on the phone)
  onPreferenceChange?: (preference: ThemePreference) => void
}

// The colors of the app. "system" follows the phone, also when it changes while the app is open
export function ThemeProvider({
  children,
  initialPreference = 'system',
  onPreferenceChange,
}: ThemeProviderProps) {
  const system = useColorScheme()
  const [preference, setPreference] = useState<ThemePreference>(initialPreference)
  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference

  const theme = useMemo(
    () => ({
      preference,
      setPreference: (next: ThemePreference) => {
        setPreference(next)
        onPreferenceChange?.(next)
      },
      scheme,
      colors: colors[scheme],
    }),
    [preference, scheme, onPreferenceChange],
  )
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider')
  return theme
}
