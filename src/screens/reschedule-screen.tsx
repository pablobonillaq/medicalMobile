import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { appointmentDate, appointmentTime } from '@/appointments/format'
import { patientActions } from '@/appointments/rules'
import { CATALOG_LANGUAGE } from '@/catalog/catalog'
import { ListStatus } from '@/components/list-status'
import { SlotPicker } from '@/components/slot-picker'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { clinicDate } from '@/config/clinic'
import { useI18n } from '@/i18n/i18n'
import type { AppointmentsStackParamList } from '@/navigation/appointments-navigator'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchAppointment, selectCurrentAppointment } from '@/store/my-appointments-slice'
import {
  rescheduleAppointment,
  rescheduleErrorCleared,
  selectRescheduleError,
  selectRescheduling,
} from '@/store/reschedule-slice'
import { space } from '@/theme/tokens'

type RescheduleScreenProps = NativeStackScreenProps<AppointmentsStackParamList, 'Reschedule'>

// Another day and time for an appointment, with the same doctor and service, as medical-web's
// reschedule page. It starts on the appointment's day, and its own time is not offered. The API
// sets it back to scheduled: the patient confirms the new time again
export function RescheduleScreen({ route, navigation }: RescheduleScreenProps) {
  const { id } = route.params
  const { t, locale } = useI18n()
  const labels = t.reschedulePage
  const dispatch = useAppDispatch()
  const { item: appointment, status } = useAppSelector(selectCurrentAppointment)
  const rescheduling = useAppSelector(selectRescheduling)
  const rescheduleError = useAppSelector(selectRescheduleError)
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [missingTime, setMissingTime] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE
  const shown = appointment?.id === id ? appointment : null

  useEffect(() => {
    dispatch(rescheduleErrorCleared())
  }, [dispatch])

  // Opened from the appointment, the store has it already
  useEffect(() => {
    if (!shown) dispatch(fetchAppointment(id))
  }, [shown, id, dispatch])

  if (!shown) {
    return (
      <Screen withHeader>
        <ListStatus
          status={status === 'notFound' ? 'failed' : status}
          empty
          labels={{ ...labels, empty: labels.unavailable }}
          onRetry={() => dispatch(fetchAppointment(id))}
        />
      </Screen>
    )
  }

  const chooseTime = (time: string | null) => {
    setStartsAt(time)
    if (time) setMissingTime(false)
  }

  const reschedule = async () => {
    if (!startsAt) {
      setMissingTime(true)
      return
    }
    const result = await dispatch(rescheduleAppointment({ id, startsAt }))
    if (rescheduleAppointment.fulfilled.match(result)) {
      navigation.popTo('Appointment', { id, changed: 'rescheduled' })
    } else if (result.payload === 'slotTaken') {
      setStartsAt(null)
      setRefreshKey((key) => key + 1)
    }
  }

  const current = [
    shown.service.name,
    `${shown.doctor.firstName} ${shown.doctor.lastName}`,
    `${appointmentDate(shown.startsAt, locale)}, ${appointmentTime(shown.startsAt, locale)}`,
  ]

  return (
    <Screen withHeader testID="reschedule-screen">
      <AppText variant="muted">{labels.intro}</AppText>
      <Card>
        <AppText variant="label">{labels.current}</AppText>
        {current.map((line, index) => (
          <AppText key={line} accessibilityLanguage={index === 0 ? catalogLang : undefined}>
            {line}
          </AppText>
        ))}
      </Card>

      {patientActions(shown, new Date()).canReschedule ? (
        <View style={styles.steps}>
          <SlotPicker
            doctorId={shown.doctor.id}
            serviceId={shown.service.id}
            labels={labels}
            value={startsAt}
            onChange={chooseTime}
            initialDate={clinicDate(new Date(shown.startsAt))}
            exclude={shown.startsAt}
            refreshKey={refreshKey}
            missingTime={missingTime}
            dateHeading={`1. ${labels.dateStep}`}
            timeHeading={`2. ${labels.timeStep}`}
          />
          {rescheduleError && (
            <Alert variant="danger" title={labels.errorTitle} announce="assertive">
              {labels.errors[rescheduleError]}
            </Alert>
          )}
          <Button
            testID="reschedule-submit"
            onPress={reschedule}
            loading={rescheduling}
            loadingLabel={labels.submitting}
          >
            {labels.submit}
          </Button>
        </View>
      ) : (
        <Alert variant="info" title={labels.notAllowedTitle}>
          {labels.notAllowed}
        </Alert>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  steps: { gap: space[3] },
})
