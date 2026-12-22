import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useI18n } from '@/i18n/i18n'
import { AppointmentScreen } from '@/screens/appointment-screen'
import { AppointmentsScreen } from '@/screens/appointments-screen'
import { BookScreen } from '@/screens/book-screen'
import { RescheduleScreen } from '@/screens/reschedule-screen'

// The screens of the Appointments tab (patients only), and the parameters each one takes
export type AppointmentsStackParamList = {
  Appointments: undefined
  // changed: what was just done to it on the screen before, to say it went well
  Appointment: { id: string; changed?: 'booked' | 'rescheduled' }
  Book: undefined
  Reschedule: { id: string }
}

const Stack = createNativeStackNavigator<AppointmentsStackParamList>()

// The patient's appointments, booking and moving them. Each screen after the list opens with a
// header: its title and the back button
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
      <Stack.Screen name="Book" component={BookScreen} options={{ title: t.bookingPage.title }} />
      <Stack.Screen
        name="Reschedule"
        component={RescheduleScreen}
        options={{ title: t.reschedulePage.title }}
      />
    </Stack.Navigator>
  )
}
