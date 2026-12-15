import { useEffect, useRef } from 'react'
import { AccessibilityInfo, StyleSheet, View } from 'react-native'
import { useI18n } from '@/i18n/i18n'
import {
  checkApiHealth,
  selectApiChecking,
  selectApiStatus,
  type ApiStatus as Status,
} from '@/store/api-status-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import { AppText } from './ui/app-text'
import { Button } from './ui/button'

// Whether the API answers, as the saga in the store finds it (as in medical-web). The text says
// it, so the color of the dot is only a help. A change while the app is open is announced to
// screen readers; when the API is down, the person can try again
export function ApiStatus() {
  const { t } = useI18n()
  const { colors } = useTheme()
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectApiStatus)
  const checking = useAppSelector(selectApiChecking)
  const previous = useRef(status)

  useEffect(() => {
    const before = previous.current
    previous.current = status
    if (before === 'online' && status === 'offline') {
      AccessibilityInfo.announceForAccessibility(t.apiStatus.lost)
    }
    if (before === 'offline' && status === 'online') {
      AccessibilityInfo.announceForAccessibility(t.apiStatus.restored)
    }
  }, [status, t])

  const dots: Record<Status, string> = {
    unknown: colors.mutedForeground,
    online: colors.success,
    offline: colors.danger,
  }
  return (
    <View style={styles.status}>
      <View style={styles.label}>
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.dot, { backgroundColor: dots[status] }]}
        />
        <AppText variant="muted">{t.apiStatus[status]}</AppText>
      </View>
      {status === 'offline' && (
        <Button
          variant="secondary"
          loading={checking}
          loadingLabel={t.apiStatus.unknown}
          onPress={() => dispatch(checkApiHealth())}
        >
          {t.apiStatus.retry}
        </Button>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  status: { gap: space[3], alignItems: 'flex-start' },
  label: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dot: { width: 8, height: 8, borderRadius: 4 },
})
