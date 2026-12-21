import type { ReactNode } from 'react'
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

type ScreenProps = {
  children: ReactNode
  // Under a navigation header (with the back button), which already keeps clear of the status bar
  withHeader?: boolean
  // Pull to refresh: what to load again, and whether it is loading
  onRefresh?: () => void
  refreshing?: boolean
  // For the end-to-end tests (e2e/)
  testID?: string
}

// A screen inside the safe area (notch, status bar and the sides of a phone held sideways) that
// scrolls when its content, or a large system font, does not fit. The bottom is left to the tab
// bar, which already keeps clear of the navigation bar
export function Screen({
  children,
  withHeader = false,
  onRefresh,
  refreshing = false,
  testID,
}: ScreenProps) {
  const { colors } = useTheme()
  return (
    <SafeAreaView
      edges={withHeader ? ['left', 'right'] : ['top', 'left', 'right']}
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
          refreshControl={
            onRefresh && (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
                progressBackgroundColor={colors.surface}
              />
            )
          }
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
