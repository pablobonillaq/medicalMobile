import { render } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { Provider } from 'react-redux'
import type { Locale } from '@/i18n/config'
import { I18nProvider } from '@/i18n/i18n'
import { makeStore, type RootState } from '@/store/store'
import { ThemeProvider, type ThemePreference } from '@/theme/theme'

type Options = { locale?: Locale; theme?: ThemePreference; state?: Partial<RootState> }

// Renders inside the providers of the app, in Spanish and the light theme unless asked otherwise,
// with a store of its own (its sagas are not started: a test runs the ones it needs)
export const renderWithProviders = async (
  ui: ReactElement,
  { locale = 'es', theme = 'light', state }: Options = {},
) => {
  const store = makeStore(state)
  const view = await render(
    <Provider store={store}>
      <ThemeProvider initialPreference={theme}>
        <I18nProvider initialLocale={locale}>{ui}</I18nProvider>
      </ThemeProvider>
    </Provider>,
  )
  return { ...view, store }
}
