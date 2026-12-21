import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useI18n } from '@/i18n/i18n'
import { DoctorsScreen } from '@/screens/doctors-screen'
import { HomeScreen } from '@/screens/home-screen'
import { ServicesScreen } from '@/screens/services-screen'

// The screens of the Home tab, and the parameters each one takes. serviceId: only the doctors who
// offer that service
export type HomeStackParamList = {
  Home: undefined
  Services: undefined
  Doctors: { serviceId: string } | undefined
}

const Stack = createNativeStackNavigator<HomeStackParamList>()

// The clinic, and from it its services and its doctors. Those two open with a header: its title
// is the screen's, and its back button goes back to the clinic (Android's back button and the
// swipe from the edge on iOS too)
export function HomeNavigator() {
  const { t } = useI18n()

  return (
    <Stack.Navigator>
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Services"
        component={ServicesScreen}
        options={{ title: t.servicesPage.title }}
      />
      <Stack.Screen
        name="Doctors"
        component={DoctorsScreen}
        options={{ title: t.doctorsPage.title }}
      />
    </Stack.Navigator>
  )
}
