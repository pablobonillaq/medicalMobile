import { StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { I18nProvider } from '@/i18n/i18n'
import { AppNavigator } from '@/navigation/app-navigator'
import { savePreference, useSavedPreferences } from '@/preferences/preferences'
import { StoreProvider } from '@/store/store-provider'
import { ThemeProvider, useTheme, type ThemePreference } from '@/theme/theme'
import type { Locale } from '@/i18n/config'

// The status bar's icons, light on the dark theme and dark on the light one. The app is drawn
// edge to edge, so the screen's background shows behind it
function ThemedStatusBar() {
  const { scheme } = useTheme()
  return <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
}

// Outside the component, so the providers always get the same functions
const saveTheme = (theme: ThemePreference) => savePreference('theme', theme)
const saveLocale = (locale: Locale) => savePreference('locale', locale)

// The root of the app: the store, the safe area (notch, status and navigation bars), the theme
// and the language, around its navigation. It starts with the theme and the language chosen
// before, so it waits the moment it takes to read them
export function App() {
  const preferences = useSavedPreferences()
  if (!preferences) return null

  return (
    <StoreProvider>
      <SafeAreaProvider>
        <ThemeProvider initialPreference={preferences.theme} onPreferenceChange={saveTheme}>
          <I18nProvider initialLocale={preferences.locale} onLocaleChange={saveLocale}>
            <ThemedStatusBar />
            <AppNavigator />
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </StoreProvider>
  )
}
