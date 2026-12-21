import type { ReactNode } from 'react'
import { Modal, StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { AppText } from './app-text'

type DialogProps = {
  open: boolean
  title: string
  // Android's back button: as the dialog's own way out (cancel, keep)
  onClose: () => void
  children: ReactNode
  testID?: string
}

// A dialog over the screen, as medical-web's. A modal: screen readers stay inside it until it
// closes, and the screen behind it is dimmed
export function Dialog({ open, title, onClose, children, testID }: DialogProps) {
  const { colors } = useTheme()

  return (
    <Modal
      testID={testID}
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View
          accessibilityViewIsModal
          style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <AppText variant="heading">{title}</AppText>
          {children}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: space[6] },
  dialog: { gap: space[4], padding: space[6], borderRadius: radius.md, borderWidth: 1 },
})
