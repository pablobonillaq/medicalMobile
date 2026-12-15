import type { Preview } from '@storybook/react-native-web-vite'
import { useEffect } from 'react'
import { Provider } from 'react-redux'
import { View } from 'react-native'
import type { Locale } from '@/i18n/config'
import { I18nProvider } from '@/i18n/i18n'
import { makeStore } from '@/store/store'
import { ThemeProvider, useTheme, type ThemePreference } from '@/theme/theme'

// The story on the background of the theme, as a screen of the app, and the page around it too
function Background({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme()
  useEffect(() => {
    document.body.style.backgroundColor = colors.background
  }, [colors.background])
  return <View style={{ padding: 24, backgroundColor: colors.background }}>{children}</View>
}

const preview: Preview = {
  // A documentation page for every component, built from its stories and its props
  tags: ['autodocs'],
  parameters: {
    // Any axe violation marks the story as failed in the Accessibility panel
    a11y: { test: 'error' },
  },
  // "Tema" and "Idioma" in the toolbar: every story in both themes and both languages
  globalTypes: {
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Tema',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Claro' },
          { value: 'dark', title: 'Oscuro' },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: 'Language',
      toolbar: {
        title: 'Idioma',
        icon: 'globe',
        items: [
          { value: 'es', title: 'Español' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light', locale: 'es' },
  decorators: [
    // The providers of the app. The key starts them again when the toolbar changes
    (Story, context) => {
      const theme = context.globals.theme as ThemePreference
      const locale = context.globals.locale as Locale
      return (
        <Provider store={makeStore(context.parameters.state)}>
          <ThemeProvider key={theme} initialPreference={theme}>
            <I18nProvider key={locale} initialLocale={locale}>
              <Background>
                <Story />
              </Background>
            </I18nProvider>
          </ThemeProvider>
        </Provider>
      )
    },
  ],
}

export default preview
