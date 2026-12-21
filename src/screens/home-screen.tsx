import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { CompositeScreenProps } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { ApiStatus } from '@/components/api-status'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import type { TabParamList } from '@/navigation/app-navigator'
import type { HomeStackParamList } from '@/navigation/home-navigator'
import { useAppSelector } from '@/store/hooks'
import { selectSessionUser } from '@/store/session-slice'

type HomeScreenProps = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'Home'>,
  BottomTabScreenProps<TabParamList>
>

// The first screen: the clinic, whether the service can be reached, the way to its services and
// doctors and, without a session, to signing in or creating an account (the Account tab)
export function HomeScreen({ navigation }: HomeScreenProps) {
  const { t } = useI18n()
  const user = useAppSelector(selectSessionUser)

  return (
    <Screen>
      <AppText variant="title">{t.metadata.siteName}</AppText>
      <AppText variant="muted">{t.metadata.description}</AppText>
      <ApiStatus />
      <Card>
        <AppText variant="heading">{t.home.title}</AppText>
        <AppText variant="muted">{t.home.intro}</AppText>
        <Button
          variant="secondary"
          testID="home-services"
          onPress={() => navigation.navigate('Services')}
        >
          {t.home.seeServices}
        </Button>
        <Button
          variant="secondary"
          testID="home-doctors"
          onPress={() => navigation.navigate('Doctors')}
        >
          {t.home.meetDoctors}
        </Button>
      </Card>
      {!user && (
        <Card>
          <AppText variant="heading">{t.home.patientsTitle}</AppText>
          <AppText variant="muted">{t.home.patientsIntro}</AppText>
          <Button onPress={() => navigation.navigate('AccountTab', { screen: 'Register' })}>
            {t.home.register}
          </Button>
          <Button
            variant="ghost"
            onPress={() => navigation.navigate('AccountTab', { screen: 'SignIn' })}
          >
            {t.home.signIn}
          </Button>
        </Card>
      )}
    </Screen>
  )
}
