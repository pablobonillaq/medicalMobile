import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  createNavigationContainerRef,
  type Theme as NavigationTheme,
  type NavigatorScreenParams,
} from '@react-navigation/native'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { SettingsScreen } from '@/screens/settings-screen'
import { SessionExpiryDialog } from '@/components/session-expiry-dialog'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { restoreSession, selectExpiryStatus, selectSessionUser } from '@/store/session-slice'
import { AccountNavigator, type AccountStackParamList } from './account-navigator'
import { AppointmentsNavigator, type AppointmentsStackParamList } from './appointments-navigator'
import { HomeNavigator, type HomeStackParamList } from './home-navigator'
import { useI18n } from '@/i18n/i18n'
import { useTheme } from '@/theme/theme'
import type { Colors, ColorScheme } from '@/theme/tokens'

// The screens of the tab bar, and the parameters each one takes
export type TabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined
  // Patients only
  AppointmentsTab: NavigatorScreenParams<AppointmentsStackParamList> | undefined
  AccountTab: NavigatorScreenParams<AccountStackParamList> | undefined
  Settings: undefined
}

// For what happens outside the screens: the session's warning and its end take the person to the
// Account tab, wherever they are
export const navigationRef = createNavigationContainerRef<TabParamList>()

const toAccount = () => navigationRef.navigate('AccountTab')

const Tab = createBottomTabNavigator<TabParamList>()

// The tab bar and the screens around them in the colors of the theme (React Navigation has its own
// light and dark ones). The fonts stay the platform's, as React Navigation's themes have them
export const navigationTheme = (scheme: ColorScheme, colors: Colors): NavigationTheme => {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.foreground,
      border: colors.border,
      notification: colors.danger,
    },
  }
}

// The app's navigation: a tab bar with the home screen, the account and the settings, and the
// appointments for a signed-in patient. Each screen shows its own title, so the tabs have no
// header. At launch it reads the saved session
export function AppNavigator() {
  const { t } = useI18n()
  const { scheme, colors } = useTheme()
  const dispatch = useAppDispatch()
  const expiry = useAppSelector(selectExpiryStatus)
  const patient = useAppSelector(selectSessionUser)?.role === 'patient'
  const tabCount = patient ? 4 : 3

  useEffect(() => {
    dispatch(restoreSession())
  }, [dispatch])

  // The session ended: the sign-in screen says so (SignInScreen)
  useEffect(() => {
    if (expiry === 'expired') toAccount()
  }, [expiry])

  // On iOS React Navigation would name each tab for VoiceOver in English ("Inicio, tab, 1 of 3"):
  // here it is named in the app's language. On Android TalkBack says it itself, from the tab role
  // testID: the end-to-end tests find the tabs by it, whatever the language (e2e/)
  const tab = (label: string, index: number, testID: string) => ({
    title: label,
    tabBarButtonTestID: testID,
    tabBarAccessibilityLabel: Platform.select({
      ios: t.mobile.tabs.position
        .replace('{label}', label)
        .replace('{index}', String(index))
        .replace('{count}', String(tabCount)),
    }),
  })

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme(scheme, colors)}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          // The color of secondary text: it keeps the contrast of the labels at 4.5:1 or more
          tabBarInactiveTintColor: colors.mutedForeground,
          // Labels only, until the app has icons
          tabBarIconStyle: { display: 'none' },
          tabBarLabelStyle: { fontSize: 14 },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeNavigator}
          options={tab(t.mobile.tabs.home, 1, 'tab-home')}
        />
        {patient && (
          <Tab.Screen
            name="AppointmentsTab"
            component={AppointmentsNavigator}
            options={tab(t.mobile.tabs.appointments, 2, 'tab-appointments')}
          />
        )}
        <Tab.Screen
          name="AccountTab"
          component={AccountNavigator}
          options={tab(t.mobile.tabs.account, tabCount - 1, 'tab-account')}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={tab(t.mobile.tabs.settings, tabCount, 'tab-settings')}
        />
      </Tab.Navigator>
      <SessionExpiryDialog onSignInAgain={toAccount} />
    </NavigationContainer>
  )
}
