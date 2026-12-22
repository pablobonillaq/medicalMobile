import { StyleSheet, View } from 'react-native'
import { calendarDate } from '@/appointments/format'
import { addDays } from '@/config/clinic'
import { useI18n } from '@/i18n/i18n'
import { space } from '@/theme/tokens'
import { AppText } from './ui/app-text'
import { Button } from './ui/button'
import { ChoiceGroup } from './ui/choice-group'

const DAY_MS = 86_400_000

// Whole days from one date to another: "2030-11-26" to "2030-12-03" is 7
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)

type DayPickerProps = {
  label: string
  hint: string
  // The first and the last day to choose from, "2030-11-26"
  first: string
  last: string
  value: string
  onChange: (day: string) => void
}

// The days to choose from, a week at a time, instead of a calendar: each day is a radio button
// with a short label ("mar, 26 nov"), and screen readers hear the whole date. Moving to another
// week chooses its first day, so the times shown are always of a day in sight
export function DayPicker({ label, hint, first, last, value, onChange }: DayPickerProps) {
  const { t, locale } = useI18n()
  const labels = t.mobile.booking
  const week = Math.floor(daysBetween(first, value) / 7)
  const start = addDays(first, week * 7)
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index)).filter(
    (day) => day <= last,
  )
  // A date without time: noon UTC is the same day everywhere, as in calendarDate
  const short = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

  const toWeek = (offset: number) => onChange(addDays(first, (week + offset) * 7))

  return (
    <View style={styles.picker}>
      <ChoiceGroup
        label={label}
        value={value}
        onChange={onChange}
        options={days.map((day) => ({
          value: day,
          label: short.format(new Date(`${day}T12:00:00.000Z`)),
          accessibilityLabel: calendarDate(day, locale),
          testID: `day-${day}`,
        }))}
      />
      <AppText variant="muted">{hint}</AppText>
      <View style={styles.weeks}>
        <View style={styles.week}>
          <Button variant="secondary" disabled={week === 0} onPress={() => toWeek(-1)}>
            {labels.previousWeek}
          </Button>
        </View>
        <View style={styles.week}>
          <Button
            testID="next-week"
            variant="secondary"
            disabled={addDays(start, 7) > last}
            onPress={() => toWeek(1)}
          >
            {labels.nextWeek}
          </Button>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  picker: { gap: space[2] },
  weeks: { flexDirection: 'row', gap: space[2] },
  week: { flex: 1 },
})
