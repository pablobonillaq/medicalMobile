import { Pressable, StyleSheet, View, type PressableProps } from 'react-native'
import { appointmentDate, appointmentTime } from '@/appointments/format'
import type { Appointment } from '@/appointments/types'
import { CATALOG_LANGUAGE } from '@/catalog/catalog'
import { AppText } from '@/components/ui/app-text'
import { useI18n } from '@/i18n/i18n'
import { useTheme } from '@/theme/theme'
import { MIN_TOUCH_SIZE, radius, space } from '@/theme/tokens'
import { AppointmentStatusBadge } from './appointment-status-badge'

type AppointmentCardProps = Omit<PressableProps, 'children' | 'style' | 'onPress'> & {
  appointment: Appointment
  onPress: () => void
}

// An appointment as a card that opens it, as medical-web's appointment list: its date and time,
// the service, the doctor and the status. Screen readers hear one button with all of it
export function AppointmentCard({ appointment, onPress, ...props }: AppointmentCardProps) {
  const { t, locale } = useI18n()
  const { colors } = useTheme()
  const statuses = t.appointmentPage.statuses
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE
  const when = `${appointmentDate(appointment.startsAt, locale)}, ${appointmentTime(appointment.startsAt, locale)}`
  const doctor = `${appointment.doctor.firstName} ${appointment.doctor.lastName}`

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when}. ${appointment.service.name}, ${doctor}. ${statuses[appointment.status]}`}
      testID={`appointment-${appointment.id}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}
      {...props}
    >
      <AppText variant="heading" style={{ color: colors.primary }}>
        {when}
      </AppText>
      <AppText variant="muted">
        <AppText variant="muted" accessibilityLanguage={catalogLang}>
          {appointment.service.name}
        </AppText>
        {` · ${doctor}`}
      </AppText>
      <View style={styles.status}>
        <AppointmentStatusBadge status={appointment.status} labels={statuses} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: space[2],
    padding: space[4],
    minHeight: MIN_TOUCH_SIZE,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  pressed: { opacity: 0.7 },
  status: { flexDirection: 'row' },
})
