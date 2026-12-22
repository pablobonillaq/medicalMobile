import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { appointmentDate, appointmentTime } from '@/appointments/format'
import { patientActions } from '@/appointments/rules'
import { CATALOG_LANGUAGE } from '@/catalog/catalog'
import { formatMinutes } from '@/catalog/format'
import { AppointmentStatusBadge } from '@/components/appointment-status-badge'
import { ListStatus } from '@/components/list-status'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Screen } from '@/components/ui/screen'
import { TextField } from '@/components/ui/text-field'
import { useI18n } from '@/i18n/i18n'
import type { AppointmentsStackParamList } from '@/navigation/appointments-navigator'
import {
  cancelAppointment,
  changeErrorCleared,
  confirmAppointment,
  selectChangeError,
  selectChanging,
} from '@/store/appointment-changes-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchAppointment, selectCurrentAppointment } from '@/store/my-appointments-slice'
import { space } from '@/theme/tokens'

type AppointmentScreenProps = NativeStackScreenProps<AppointmentsStackParamList, 'Appointment'>

// What the last change was, here or on the screen before (booking, moving), to say it went well
type Done = 'confirmed' | 'cancelled' | 'booked' | 'rescheduled' | null

// One of the patient's appointments, as medical-web's appointment page: what, who and when (at
// the clinic's time), its status, and what the patient may do with it now. The API checks the
// rules again: the buttons only follow them
export function AppointmentScreen({ route, navigation }: AppointmentScreenProps) {
  const { id, changed } = route.params
  const { t, locale } = useI18n()
  const labels = t.appointmentPage
  const dispatch = useAppDispatch()
  const { item: appointment, status } = useAppSelector(selectCurrentAppointment)
  const changing = useAppSelector(selectChanging)
  const changeError = useAppSelector(selectChangeError)
  const [done, setDone] = useState<Done>(null)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string>()
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE

  const load = () => {
    dispatch(fetchAppointment(id))
  }

  useEffect(() => {
    dispatch(fetchAppointment(id))
    dispatch(changeErrorCleared())
  }, [id, dispatch])

  // Said once: the parameter is forgotten, so coming back here again says it only if done again
  useEffect(() => {
    if (!changed) return
    setDone(changed)
    navigation.setParams({ changed: undefined })
  }, [changed, navigation])

  if (!appointment || appointment.id !== id) {
    return (
      <Screen withHeader>
        <ListStatus
          status={status === 'notFound' ? 'failed' : status}
          empty
          labels={{ ...labels, empty: labels.unavailable }}
          onRetry={load}
        />
      </Screen>
    )
  }

  const actions = patientActions(appointment, new Date())
  const date = appointmentDate(appointment.startsAt, locale)
  const time = appointmentTime(appointment.startsAt, locale)

  const confirm = async () => {
    setDone(null)
    const result = await dispatch(confirmAppointment(appointment.id))
    if (confirmAppointment.fulfilled.match(result)) setDone('confirmed')
  }

  const openCancel = () => {
    dispatch(changeErrorCleared())
    setReason('')
    setReasonError(undefined)
    setCancelling(true)
  }

  // The reason is optional; when given, the API asks for at least 3 characters
  const cancel = async () => {
    const trimmed = reason.trim()
    if (trimmed.length > 0 && trimmed.length < 3) {
      setReasonError(labels.reasonTooShort)
      return
    }
    setDone(null)
    const result = await dispatch(
      cancelAppointment({ id: appointment.id, reason: trimmed || undefined }),
    )
    if (cancelAppointment.fulfilled.match(result)) {
      setCancelling(false)
      setDone('cancelled')
    }
  }

  const rows: [string, string, string?][] = [
    [labels.service, appointment.service.name, catalogLang],
    [labels.doctor, `${appointment.doctor.firstName} ${appointment.doctor.lastName}`],
    [labels.date, date],
    [labels.time, `${time} (${labels.timeZoneNote})`],
    [labels.duration, formatMinutes(locale, appointment.service.durationMinutes)],
  ]

  return (
    <Screen
      withHeader
      onRefresh={load}
      refreshing={status === 'loading'}
      testID="appointment-screen"
    >
      {done && (
        <Alert variant="success" announce="polite">
          {
            {
              confirmed: labels.confirmed,
              cancelled: labels.cancelled,
              booked: t.bookingPage.booked,
              rescheduled: t.reschedulePage.rescheduled,
            }[done]
          }
        </Alert>
      )}
      {changeError && !cancelling && (
        <Alert variant="danger" title={labels.errorTitle} announce="assertive">
          {labels.errors[changeError]}
        </Alert>
      )}

      <Card>
        {rows.map(([label, value, lang]) => (
          <View key={label} style={styles.row}>
            <AppText variant="label">{label}</AppText>
            <AppText accessibilityLanguage={lang}>{value}</AppText>
          </View>
        ))}
        <View style={styles.row}>
          <AppText variant="label">{labels.status}</AppText>
          <View style={styles.badge}>
            <AppointmentStatusBadge status={appointment.status} labels={labels.statuses} />
          </View>
        </View>
        {appointment.notes && (
          <View style={styles.row}>
            <AppText variant="label">{labels.notes}</AppText>
            <AppText>{appointment.notes}</AppText>
          </View>
        )}
      </Card>

      {(actions.canConfirm || actions.canCancel || actions.tooLateToCancel) && (
        <View style={styles.actions}>
          <AppText variant="heading">{labels.actions}</AppText>
          {actions.canConfirm && (
            <Button
              testID="appointment-confirm"
              onPress={confirm}
              loading={changing && !cancelling}
              loadingLabel={labels.confirming}
            >
              {labels.confirm}
            </Button>
          )}
          {actions.canReschedule && (
            <Button
              testID="appointment-reschedule"
              variant="secondary"
              onPress={() => navigation.navigate('Reschedule', { id: appointment.id })}
            >
              {labels.reschedule}
            </Button>
          )}
          {actions.canCancel && (
            <Button testID="appointment-cancel" variant="danger" onPress={openCancel}>
              {labels.cancel}
            </Button>
          )}
          {actions.tooLateToCancel && <Alert variant="info">{labels.tooLate}</Alert>}
        </View>
      )}

      <Dialog
        testID="cancel-dialog"
        open={cancelling}
        title={labels.cancelTitle}
        onClose={() => setCancelling(false)}
      >
        <AppText>
          {labels.cancelDescription.replace('{date}', date).replace('{time}', time)}
        </AppText>
        {changeError && (
          <Alert variant="danger" title={labels.errorTitle} announce="assertive">
            {labels.errors[changeError]}
          </Alert>
        )}
        <TextField
          testID="cancel-reason"
          label={labels.cancelReason}
          hint={labels.cancelReasonHint}
          error={reasonError}
          value={reason}
          onChangeText={(text) => {
            setReason(text)
            setReasonError(undefined)
          }}
          maxLength={500}
          multiline
        />
        <Button
          testID="cancel-confirm"
          variant="danger"
          onPress={cancel}
          loading={changing}
          loadingLabel={labels.cancelling}
        >
          {labels.confirmCancel}
        </Button>
        <Button variant="secondary" onPress={() => setCancelling(false)}>
          {labels.keep}
        </Button>
      </Dialog>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { gap: space[1] },
  badge: { flexDirection: 'row' },
  actions: { gap: space[3] },
})
