import { StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { I18nProvider } from '@/i18n/i18n'
import { HomeScreen } from '@/screens/home-screen'
import { StoreProvider } from '@/store/store-provider'
import { ThemeProvider, useTheme } from '@/theme/theme'

// The status bar's icons, light on the dark theme and dark on the light one. The app is drawn
// edge to edge, so the screen's background shows behind it
function ThemedStatusBar() {
  const { scheme } = useTheme()
  return <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
}

// The root of the app: the store, the safe area (notch, status and navigation bars), the theme
// and the language, around its screens
export function App() {
  return (
    <StoreProvider>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <ThemedStatusBar />
            <HomeScreen />
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </StoreProvider>
  )
}
