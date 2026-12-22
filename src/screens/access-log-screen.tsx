import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { ListStatus } from '@/components/list-status'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { CLINIC_TIME_ZONE } from '@/config/clinic'
import { useI18n } from '@/i18n/i18n'
import type { AccessLogEntry } from '@/patients/types'
import { fetchAccessLog, selectAccessLog } from '@/store/access-log-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { space } from '@/theme/tokens'

// Who of the staff opened or changed the patient's record, the latest first, as medical-web's
// access log page: a card for each time, with when (at the clinic's time), who and what. The
// older ones come a page at a time, below the ones already read
export function AccessLogScreen() {
  const { t, locale } = useI18n()
  const labels = t.accessLogPage
  const dispatch = useAppDispatch()
  const { entries, status, page, total } = useAppSelector(selectAccessLog)

  useEffect(() => {
    dispatch(fetchAccessLog(1))
  }, [dispatch])

  // "26 nov 2026, 9:05": the moment at the clinic, as each language writes it
  const moment = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: CLINIC_TIME_ZONE,
  })
  // The doctor's name, or the role of other staff, whose names the API keeps private
  const who = ({ actor }: AccessLogEntry) =>
    actor.name ? `${actor.name} · ${t.account.roles[actor.role]}` : t.account.roles[actor.role]
  const what = (entry: AccessLogEntry) =>
    labels.actions[entry.action].replace('{resource}', labels.resources[entry.resource])

  return (
    <Screen
      withHeader
      onRefresh={() => dispatch(fetchAccessLog(1))}
      refreshing={status === 'loading' && entries.length > 0}
      testID="access-log-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <ListStatus
        status={status}
        empty={entries.length === 0}
        labels={labels}
        onRetry={() => dispatch(fetchAccessLog(page + 1))}
      />
      {entries.length > 0 && <AppText variant="muted">{labels.timeZoneNote}</AppText>}
      {entries.map((entry) => (
        <Card key={entry.id}>
          <View style={styles.row}>
            <AppText variant="label">{labels.when}</AppText>
            <AppText>{moment.format(new Date(entry.createdAt))}</AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="label">{labels.who}</AppText>
            <AppText>{who(entry)}</AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="label">{labels.what}</AppText>
            <AppText style={entry.action === 'denied' && styles.denied}>{what(entry)}</AppText>
          </View>
        </Card>
      ))}
      {entries.length < total && status !== 'failed' && (
        <Button
          variant="secondary"
          loading={status === 'loading'}
          loadingLabel={labels.loading}
          onPress={() => dispatch(fetchAccessLog(page + 1))}
        >
          {labels.older}
        </Button>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { gap: space[1] },
  // A denied attempt stands out; the words already say it
  denied: { fontWeight: '600' },
})
