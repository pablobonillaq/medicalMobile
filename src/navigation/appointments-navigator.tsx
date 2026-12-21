import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useI18n } from '@/i18n/i18n'
import { AppointmentScreen } from '@/screens/appointment-screen'
import { AppointmentsScreen } from '@/screens/appointments-screen'

// The screens of the Appointments tab (patients only), and the parameters each one takes
export type AppointmentsStackParamList = {
  Appointments: undefined
  Appointment: { id: string }
}

const Stack = createNativeStackNavigator<AppointmentsStackParamList>()

// The patient's appointments, and each one opens with a header: its title and the back button
export function AppointmentsNavigator() {
  const { t } = useI18n()

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Appointments"
        component={AppointmentsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Appointment"
        component={AppointmentScreen}
        options={{ title: t.appointmentPage.title }}
      />
    </Stack.Navigator>
  )
}
