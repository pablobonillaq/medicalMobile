import type { ReactNode } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

// A screen inside the safe area (notch, status bar and the sides of a phone held sideways) that
// scrolls when its content, or a large system font, does not fit. The bottom is left to the tab
// bar, which already keeps clear of the navigation bar
export function Screen({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space[6], padding: space[6] },
})
