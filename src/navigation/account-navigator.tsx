import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { ActivityIndicator, View, StyleSheet } from 'react-native'
import { AppText } from '@/components/ui/app-text'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import { AccountScreen } from '@/screens/account-screen'
import { RegisterScreen } from '@/screens/register-screen'
import { SignInScreen } from '@/screens/sign-in-screen'
import { useAppSelector } from '@/store/hooks'
import { selectRestoringSession, selectSessionUser } from '@/store/session-slice'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import { AccessLogScreen } from '@/screens/access-log-screen'
import { ProfileScreen } from '@/screens/profile-screen'
import { MedicalHistoryScreen } from '@/screens/medical-history-screen'
import { MyFilesScreen } from '@/screens/my-files-screen'

// The screens of the Account tab, and the parameters each one takes. created: the account was
// made, but the person still has to sign in. The ones after Account are a patient’s
export type AccountStackParamList = {
  SignIn: { created?: boolean } | undefined
  Register: undefined
  Account: undefined
  Profile: undefined
  AccessLog: undefined
  MedicalHistory: undefined
  Files: undefined
}

const Stack = createNativeStackNavigator<AccountStackParamList>()

// Signed out: sign in, or create an account. Signed in: the account. React Navigation changes
// between them when the session starts or ends, so a signed-out person can never go back to the
// account with the back button. The first screens show their own title, so they have no header;
// the patient's profile, record and access log open with one, with their title and the back
// button
export function AccountNavigator() {
  const { t } = useI18n()
  const { colors } = useTheme()
  const user = useAppSelector(selectSessionUser)
  const restoring = useAppSelector(selectRestoringSession)

  if (restoring) {
    return (
      <Screen>
        <View style={styles.restoring}>
          <ActivityIndicator color={colors.primary} aria-hidden />
          <AppText variant="muted">{t.mobile.account.restoring}</AppText>
        </View>
      </Screen>
    )
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <>
          <Stack.Screen name="Account" component={AccountScreen} />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ headerShown: true, title: t.profilePage.title }}
          />
          <Stack.Screen
            name="AccessLog"
            component={AccessLogScreen}
            options={{ headerShown: true, title: t.accessLogPage.title }}
          />
          <Stack.Screen
            name="MedicalHistory"
            component={MedicalHistoryScreen}
            options={{ headerShown: true, title: t.myMedicalHistoryPage.title }}
          />
          <Stack.Screen
            name="Files"
            component={MyFilesScreen}
            options={{ headerShown: true, title: t.myFilesPage.title }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="SignIn" component={SignInScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      )}
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  restoring: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
})
