import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { appointmentDate } from '@/appointments/format'
import { ListStatus } from '@/components/list-status'
import { AppText } from '@/components/ui/app-text'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import { HISTORY_TEXT_FIELDS, type MedicalHistory } from '@/medical-records/types'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchMyMedicalHistory, selectMyMedicalHistory } from '@/store/my-record-slice'
import { space } from '@/theme/tokens'

// The patient's medical history, to read, as medical-web's "Mis antecedentes médicos": the
// blood type and each summary, or "Sin registrar", with when and by whom it was last changed.
// Only the treating doctor changes it
export function MedicalHistoryScreen() {
  const { t, locale } = useI18n()
  const labels = t.myMedicalHistoryPage
  const fields = t.medicalHistory
  const dispatch = useAppDispatch()
  const { item: history, status } = useAppSelector(selectMyMedicalHistory)

  useEffect(() => {
    dispatch(fetchMyMedicalHistory())
  }, [dispatch])

  // "Actualizados el viernes, 20 de noviembre de 2026 por Ana Garay.": only doctors have a name
  const updated = ({ updatedAt, updatedBy }: MedicalHistory) => {
    const date = appointmentDate(updatedAt, locale)
    return updatedBy.name
      ? fields.updated.replace('{date}', date).replace('{name}', updatedBy.name)
      : fields.updatedNoName.replace('{date}', date)
  }

  const rows = (item: MedicalHistory): [string, string | null][] => [
    [fields.bloodType, item.bloodType],
    ...HISTORY_TEXT_FIELDS.map((field): [string, string | null] => [
      fields.fields[field],
      item[field],
    ]),
  ]

  return (
    <Screen
      withHeader
      onRefresh={() => dispatch(fetchMyMedicalHistory())}
      refreshing={status === 'loading' && history !== null}
      testID="medical-history-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <ListStatus
        status={status}
        empty={!history}
        labels={{ ...labels, empty: fields.none }}
        onRetry={() => dispatch(fetchMyMedicalHistory())}
      />
      {history && (
        <>
          <AppText variant="muted">{updated(history)}</AppText>
          <Card>
            {rows(history).map(([label, value]) => (
              <View key={label} style={styles.row}>
                <AppText variant="label">{label}</AppText>
                {/* The doctor's text keeps its line breaks */}
                <AppText variant={value ? 'body' : 'muted'}>{value ?? fields.notRecorded}</AppText>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { gap: space[1] },
})
