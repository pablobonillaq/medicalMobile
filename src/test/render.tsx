import { render } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import type { Locale } from '@/i18n/config'
import { I18nProvider } from '@/i18n/i18n'
import { ThemeProvider, type ThemePreference } from '@/theme/theme'

type Options = { locale?: Locale; theme?: ThemePreference }

// Renders inside the providers of the app, in Spanish and the light theme unless asked otherwise
export const renderWithProviders = (
  ui: ReactElement,
  { locale = 'es', theme = 'light' }: Options = {},
) =>
  render(
    <ThemeProvider initialPreference={theme}>
      <I18nProvider initialLocale={locale}>{ui}</I18nProvider>
    </ThemeProvider>,
  )
