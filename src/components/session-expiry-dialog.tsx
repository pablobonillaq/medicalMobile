import { Modal, StyleSheet, View } from 'react-native'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n/i18n'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectExpiresAt,
  selectExpiryStatus,
  signOut,
  warningDismissed,
} from '@/store/session-slice'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

type SessionExpiryDialogProps = {
  // After signing out, to the screen where the person signs in again
  onSignInAgain: () => void
}

// Warns before the session ends (WCAG 2.2.1), as medical-web's dialog. The API cannot extend a
// session, so the way to keep going is to sign in again. A modal: screen readers stay inside it
// until it closes, and Android's back button closes it
export function SessionExpiryDialog({ onSignInAgain }: SessionExpiryDialogProps) {
  const { t, locale } = useI18n()
  const labels = t.sessionExpiry
  const { colors } = useTheme()
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectExpiryStatus)
  const expiresAt = useAppSelector(selectExpiresAt)

  const endsAt =
    expiresAt &&
    new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(
      new Date(expiresAt),
    )
  const dismiss = () => {
    dispatch(warningDismissed())
  }

  const signInAgain = async () => {
    await dispatch(signOut())
    onSignInAgain()
  }

  return (
    <Modal
      testID="session-expiry-dialog"
      visible={status === 'warning'}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View
          accessibilityViewIsModal
          style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <AppText variant="heading">{labels.title}</AppText>
          <AppText>{labels.description.replace('{time}', endsAt ?? '')}</AppText>
          <Button onPress={signInAgain}>{labels.signInAgain}</Button>
          <Button variant="secondary" onPress={dismiss}>
            {labels.stay}
          </Button>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: space[6] },
  dialog: { gap: space[4], padding: space[6], borderRadius: radius.md, borderWidth: 1 },
})
