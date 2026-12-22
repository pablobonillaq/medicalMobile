import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectSessionUser, signOut } from '@/store/session-slice'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AccountStackParamList } from '@/navigation/account-navigator'

type AccountScreenProps = NativeStackScreenProps<AccountStackParamList, 'Account'>

// Who is signed in, the patient's profile, and signing out. Only shown with a session
// (AccountNavigator)
export function AccountScreen({ navigation }: AccountScreenProps) {
  const { t } = useI18n()
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectSessionUser)

  return (
    <Screen>
      <AppText variant="title">{t.account.myAccount}</AppText>
      <AppText>
        {t.account.signedInAs} {user?.email}
      </AppText>
      {user?.role === 'patient' && (
        <Button testID="account-profile" onPress={() => navigation.navigate('Profile')}>
          {t.profilePage.title}
        </Button>
      )}
      <Button testID="account-sign-out" variant="secondary" onPress={() => dispatch(signOut())}>
        {t.account.signOut}
      </Button>
    </Screen>
  )
}
