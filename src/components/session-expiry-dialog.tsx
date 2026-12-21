import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useI18n } from '@/i18n/i18n'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectExpiresAt,
  selectExpiryStatus,
  signOut,
  warningDismissed,
} from '@/store/session-slice'

type SessionExpiryDialogProps = {
  // After signing out, to the screen where the person signs in again
  onSignInAgain: () => void
}

// Warns before the session ends (WCAG 2.2.1), as medical-web's dialog. The API cannot extend a
// session, so the way to keep going is to sign in again
export function SessionExpiryDialog({ onSignInAgain }: SessionExpiryDialogProps) {
  const { t, locale } = useI18n()
  const labels = t.sessionExpiry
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
    <Dialog
      testID="session-expiry-dialog"
      open={status === 'warning'}
      title={labels.title}
      onClose={dismiss}
    >
      <AppText>{labels.description.replace('{time}', endsAt ?? '')}</AppText>
      <Button onPress={signInAgain}>{labels.signInAgain}</Button>
      <Button variant="secondary" onPress={dismiss}>
        {labels.stay}
      </Button>
    </Dialog>
  )
}
