import { StatusBar, StyleSheet, Text, useColorScheme, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { ApiStatus } from '@/components/api-status'

// The root of the app: the safe area (notch, status and navigation bars), the status bar in the
// colors of the system theme, and for now one screen that says whether the API can be reached
export function App() {
  const dark = useColorScheme() === 'dark'

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SafeAreaView style={[styles.screen, dark && styles.screenDark]}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={[styles.title, dark && styles.titleDark]}>
            Clínica
          </Text>
          <ApiStatus />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  screenDark: { backgroundColor: '#0b0f17' },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 24,
  },
  title: { fontSize: 28, fontWeight: '600', color: '#111827' },
  titleDark: { color: '#f3f4f6' },
})
