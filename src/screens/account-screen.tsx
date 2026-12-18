import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectSessionUser, signOut } from '@/store/session-slice'

// Who is signed in, and signing out. Only shown with a session (AccountNavigator)
export function AccountScreen() {
  const { t } = useI18n()
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectSessionUser)

  return (
    <Screen>
      <AppText variant="title">{t.account.myAccount}</AppText>
      <AppText>
        {t.account.signedInAs} {user?.email}
      </AppText>
      <Button testID="account-sign-out" variant="secondary" onPress={() => dispatch(signOut())}>
        {t.account.signOut}
      </Button>
    </Screen>
  )
}
