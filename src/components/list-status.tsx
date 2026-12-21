import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n/i18n'
import type { LoadStatus } from '@/store/load-status'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

type ListStatusProps = {
  status: LoadStatus
  // Whether there is nothing to show yet
  empty: boolean
  labels: { loading: string; empty: string; unavailableTitle: string; unavailable: string }
  onRetry: () => void
}

// What a list read from the API says when it has no items to show, or could not be refreshed:
// loading (the first time), the API failing (with a button to try again) or an empty list
export function ListStatus({ status, empty, labels, onRetry }: ListStatusProps) {
  const { t } = useI18n()
  const { colors } = useTheme()

  if (status === 'failed') {
    return (
      <View style={styles.failed}>
        <Alert variant="warning" title={labels.unavailableTitle} announce="polite">
          {labels.unavailable}
        </Alert>
        <Button variant="secondary" onPress={onRetry}>
          {t.apiStatus.retry}
        </Button>
      </View>
    )
  }
  if (!empty) return null
  if (status === 'loaded') return <AppText variant="muted">{labels.empty}</AppText>

  // Read once by screen readers: the spinner is only seen
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.primary} aria-hidden />
      <AppText variant="muted" accessibilityLiveRegion="polite">
        {labels.loading}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  failed: { gap: space[3] },
  loading: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
})
