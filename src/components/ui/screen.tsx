import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, KeyboardAvoidingView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

// A screen inside the safe area (notch, status bar and the sides of a phone held sideways) that
// scrolls when its content, or a large system font, does not fit. The bottom is left to the tab
// bar, which already keeps clear of the navigation bar
// testID: for the end-to-end tests (e2e/)
export function Screen({ children, testID }: { children: ReactNode; testID?: string }) {
  const { colors } = useTheme()
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      {/* The keyboard pushes the content up instead of covering the field being typed in (the app
          is drawn edge to edge, so Android does not resize it), and a tap on a button works
          while it is open */}
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView
          testID={testID}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space[6], padding: space[6] },
})
