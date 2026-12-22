import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { CATALOG_LANGUAGE } from '@/catalog/catalog'
import { ListStatus } from '@/components/list-status'
import { SlotPicker } from '@/components/slot-picker'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { ChoiceGroup } from '@/components/ui/choice-group'
import { Screen } from '@/components/ui/screen'
import { TextField } from '@/components/ui/text-field'
import { useI18n } from '@/i18n/i18n'
import type { AppointmentsStackParamList } from '@/navigation/appointments-navigator'
import {
  bookAppointment,
  bookErrorCleared,
  selectBookError,
  selectBooking,
} from '@/store/booking-slice'
import { fetchDoctors, fetchServices, selectDoctors, selectServices } from '@/store/catalog-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import type { LoadStatus } from '@/store/load-status'
import { space } from '@/theme/tokens'

type BookScreenProps = NativeStackScreenProps<AppointmentsStackParamList, 'Book'>

// Booking, as medical-web's booking page, in three steps on one screen: the service, then a
// doctor who offers it and a day, then one of the free times, with optional notes. Each step
// shows once the one before it has an answer. The patient books for themselves
export function BookScreen({ navigation }: BookScreenProps) {
  const { t, locale } = useI18n()
  const labels = t.bookingPage
  const dispatch = useAppDispatch()
  const services = useAppSelector(selectServices)
  const doctors = useAppSelector(selectDoctors)
  const booking = useAppSelector(selectBooking)
  const bookError = useAppSelector(selectBookError)
  const [serviceId, setServiceId] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [missingTime, setMissingTime] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE

  useEffect(() => {
    dispatch(bookErrorCleared())
  }, [dispatch])

  useEffect(() => {
    if (services.status === 'idle') dispatch(fetchServices())
    if (doctors.status === 'idle') dispatch(fetchDoctors())
  }, [services.status, doctors.status, dispatch])

  const refresh = () => {
    dispatch(fetchServices())
    dispatch(fetchDoctors())
  }

  // Both lists are needed for the first two steps
  const statuses = [services.status, doctors.status]
  const catalogStatus: LoadStatus = statuses.includes('failed')
    ? 'failed'
    : statuses.every((status) => status === 'loaded')
      ? 'loaded'
      : 'loading'
  const ready = services.items.length > 0 && doctors.items.length > 0
  const offering = doctors.items.filter((doctor) =>
    doctor.services.some((service) => service.id === serviceId),
  )

  // Another service or doctor starts the later steps again
  const chooseService = (id: string) => {
    setServiceId(id)
    setDoctorId('')
    setStartsAt(null)
  }
  const chooseDoctor = (id: string) => {
    setDoctorId(id)
    setStartsAt(null)
  }
  const chooseTime = (time: string | null) => {
    setStartsAt(time)
    if (time) setMissingTime(false)
  }

  const book = async () => {
    if (!startsAt) {
      setMissingTime(true)
      return
    }
    const trimmed = notes.trim()
    const result = await dispatch(
      bookAppointment({ doctorId, serviceId, startsAt, ...(trimmed && { notes: trimmed }) }),
    )
    if (bookAppointment.fulfilled.match(result)) {
      // The new appointment takes this screen's place: going back leads to the list
      navigation.replace('Appointment', { id: result.payload.id, changed: 'booked' })
    } else if (result.payload === 'slotTaken') {
      // The free times changed: read them again
      setStartsAt(null)
      setRefreshKey((key) => key + 1)
    }
  }

  return (
    <Screen
      withHeader
      onRefresh={refresh}
      refreshing={catalogStatus === 'loading' && ready}
      testID="book-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <ListStatus
        status={catalogStatus}
        empty={!ready}
        labels={{ ...labels, empty: t.servicesPage.empty }}
        onRetry={refresh}
      />

      {ready && (
        <View style={styles.step}>
          <AppText variant="heading">1. {labels.serviceStep}</AppText>
          <ChoiceGroup
            label={labels.serviceLabel}
            value={serviceId}
            onChange={chooseService}
            options={services.items.map((service) => ({
              value: service.id,
              label: service.name,
              lang: catalogLang,
              testID: `service-${service.id}`,
            }))}
          />
        </View>
      )}

      {ready && serviceId !== '' && (
        <View style={styles.step}>
          <AppText variant="heading">2. {labels.doctorStep}</AppText>
          {offering.length === 0 ? (
            <AppText variant="muted">{labels.noDoctors}</AppText>
          ) : (
            <ChoiceGroup
              label={labels.doctorLabel}
              value={doctorId}
              onChange={chooseDoctor}
              options={offering.map((doctor) => ({
                value: doctor.id,
                label: `${doctor.firstName} ${doctor.lastName}`,
                testID: `doctor-${doctor.id}`,
              }))}
            />
          )}
        </View>
      )}

      {ready && doctorId !== '' && (
        <View style={styles.step}>
          <SlotPicker
            doctorId={doctorId}
            serviceId={serviceId}
            labels={labels}
            value={startsAt}
            onChange={chooseTime}
            refreshKey={refreshKey}
            missingTime={missingTime}
            timeHeading={`3. ${labels.timeStep}`}
          />
          <TextField
            label={labels.notes}
            hint={labels.notesHint}
            value={notes}
            onChangeText={setNotes}
            maxLength={500}
            multiline
          />
          {bookError && (
            <Alert variant="danger" title={labels.errorTitle} announce="assertive">
              {labels.errors[bookError]}
            </Alert>
          )}
          <Button
            testID="book-submit"
            onPress={book}
            loading={booking}
            loadingLabel={labels.submitting}
          >
            {labels.submit}
          </Button>
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  step: { gap: space[3] },
})
