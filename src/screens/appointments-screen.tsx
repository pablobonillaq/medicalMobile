import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { AppointmentCard } from '@/components/appointment-card'
import { ListStatus } from '@/components/list-status'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import type { AppointmentsStackParamList } from '@/navigation/appointments-navigator'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchPast, fetchUpcoming, selectPast, selectUpcoming } from '@/store/my-appointments-slice'
import { space } from '@/theme/tokens'

type AppointmentsScreenProps = NativeStackScreenProps<AppointmentsStackParamList, 'Appointments'>

// The patient's appointments, as medical-web's "Mis citas": the upcoming ones, the nearest first,
// and the past ones, the latest first, a page at a time. Read when the screen opens, and again
// by pulling down
export function AppointmentsScreen({ navigation }: AppointmentsScreenProps) {
  const { t } = useI18n()
  const labels = t.appointmentsPage
  const dispatch = useAppDispatch()
  const upcoming = useAppSelector(selectUpcoming)
  const past = useAppSelector(selectPast)

  const refresh = () => {
    dispatch(fetchUpcoming())
    dispatch(fetchPast(1))
  }

  useEffect(() => {
    dispatch(fetchUpcoming())
    dispatch(fetchPast(1))
  }, [dispatch])

  const open = (id: string) => navigation.navigate('Appointment', { id })
  const loading = upcoming.status === 'loading' || past.status === 'loading'
  const hasItems = upcoming.items.length + past.items.length > 0
  const sectionLabels = (empty: string) => ({ ...labels, empty })

  return (
    <Screen onRefresh={refresh} refreshing={loading && hasItems} testID="appointments-screen">
      <AppText variant="title">{labels.title}</AppText>
      <AppText variant="muted">{labels.intro}</AppText>
      <Button testID="appointments-book" onPress={() => navigation.navigate('Book')}>
        {labels.book}
      </Button>

      <View style={styles.section}>
        <AppText variant="heading">{labels.upcoming}</AppText>
        <ListStatus
          status={upcoming.status}
          empty={upcoming.items.length === 0}
          labels={sectionLabels(labels.noUpcoming)}
          onRetry={() => dispatch(fetchUpcoming())}
        />
        {upcoming.items.map((appointment) => (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            onPress={() => open(appointment.id)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <AppText variant="heading">{labels.past}</AppText>
        <ListStatus
          status={past.status}
          empty={past.items.length === 0}
          labels={sectionLabels(labels.noPast)}
          onRetry={() => dispatch(fetchPast(past.page + 1))}
        />
        {past.items.map((appointment) => (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            onPress={() => open(appointment.id)}
          />
        ))}
        {/* The next page of the history, added below the ones already read */}
        {past.items.length < past.total && past.status !== 'failed' && (
          <Button
            variant="secondary"
            loading={past.status === 'loading'}
            loadingLabel={labels.loading}
            onPress={() => dispatch(fetchPast(past.page + 1))}
          >
            {labels.older}
          </Button>
        )}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
})
