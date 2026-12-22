import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { appointmentTime, calendarDate } from '@/appointments/format'
import { addDays, clinicDate, MAX_DAYS_AHEAD } from '@/config/clinic'
import { useI18n } from '@/i18n/i18n'
import type { Dictionary } from '@/i18n/dictionaries/es'
import { fetchAvailability, selectAvailability } from '@/store/availability-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { space } from '@/theme/tokens'
import { DayPicker } from './day-picker'
import { ListStatus } from './list-status'
import { Alert } from './ui/alert'
import { AppText } from './ui/app-text'
import { ChoiceGroup } from './ui/choice-group'

// The texts that booking and moving an appointment share (bookingPage and reschedulePage)
type SlotPickerLabels = Pick<
  Dictionary['bookingPage'],
  'dateLabel' | 'dateHint' | 'timeLabel' | 'timeZoneNote' | 'noTimes' | 'invalidDate' | 'chooseTime'
>

type SlotPickerProps = {
  doctorId: string
  serviceId: string
  labels: SlotPickerLabels
  // The chosen time (startsAt), none until the patient picks one
  value: string | null
  onChange: (startsAt: string | null) => void
  // The day to start on, if it is not too far ahead, e.g. the day of the appointment being moved
  initialDate?: string
  // The appointment's own time, when moving it: it is not a new time
  exclude?: string
  // Changing it asks for the times again, e.g. after someone took the chosen one
  refreshKey?: number
  // Whether the patient tried to go on without a time
  missingTime?: boolean
  dateHeading?: string
  timeHeading?: string
}

// A day, from today to MAX_DAYS_AHEAD at the clinic, and one of the doctor's free times that
// day for the service, as medical-web's booking and reschedule steps. The times are read from
// the API each time the day changes; choosing another day forgets the time chosen
export function SlotPicker({
  doctorId,
  serviceId,
  labels,
  value,
  onChange,
  initialDate,
  exclude,
  refreshKey,
  missingTime,
  dateHeading,
  timeHeading,
}: SlotPickerProps) {
  const { t, locale } = useI18n()
  const dispatch = useAppDispatch()
  const availability = useAppSelector(selectAvailability)
  const [today] = useState(() => clinicDate(new Date()))
  const last = addDays(today, MAX_DAYS_AHEAD)
  const [date, setDate] = useState(() => (initialDate && initialDate <= last ? initialDate : today))

  useEffect(() => {
    dispatch(fetchAvailability({ doctorId, serviceId, date }))
  }, [doctorId, serviceId, date, refreshKey, dispatch])

  const chooseDate = (day: string) => {
    setDate(day)
    onChange(null)
  }

  // Only the times of this doctor, service and day: the store may still have others
  const { query } = availability
  const current =
    query?.doctorId === doctorId && query.serviceId === serviceId && query.date === date
  const status = current ? availability.status : 'loading'
  const slots = availability.slots.filter(({ startsAt }) => startsAt !== exclude)
  const lastDay = calendarDate(last, locale)

  return (
    <View style={styles.picker}>
      {dateHeading && <AppText variant="heading">{dateHeading}</AppText>}
      <DayPicker
        label={labels.dateLabel}
        hint={labels.dateHint.replace('{last}', lastDay)}
        first={today}
        last={last}
        value={date}
        onChange={chooseDate}
      />
      {timeHeading && <AppText variant="heading">{timeHeading}</AppText>}
      {status === 'invalidDate' ? (
        <Alert variant="danger" announce="polite">
          {labels.invalidDate.replace('{last}', lastDay)}
        </Alert>
      ) : status === 'loaded' && slots.length === 0 ? (
        <AppText variant="muted">{labels.noTimes}</AppText>
      ) : status === 'loaded' ? (
        <View style={styles.times}>
          <ChoiceGroup
            label={labels.timeLabel.replace('{date}', calendarDate(date, locale))}
            value={value ?? ''}
            onChange={onChange}
            options={slots.map(({ startsAt }, index) => ({
              value: startsAt,
              label: appointmentTime(startsAt, locale),
              testID: `time-${index}`,
            }))}
          />
          <AppText variant="muted">{labels.timeZoneNote}</AppText>
          {missingTime && (
            <Alert variant="danger" announce="assertive">
              {labels.chooseTime}
            </Alert>
          )}
        </View>
      ) : (
        <ListStatus
          status={status}
          empty
          labels={{ ...t.bookingPage, empty: labels.noTimes }}
          onRetry={() => dispatch(fetchAvailability({ doctorId, serviceId, date }))}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  picker: { gap: space[3] },
  times: { gap: space[2] },
})
