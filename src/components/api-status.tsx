import { useEffect, useState } from 'react'
import { getApiStatus, type ApiStatus as Status } from '@/api/health'
import { useI18n } from '@/i18n/i18n'
import { AppText } from './ui/app-text'

// Whether the app can reach the API, checked once when it opens. On Android, screen readers
// announce the answer when it arrives (accessibilityLiveRegion)
export function ApiStatus() {
  const { t } = useI18n()
  const [status, setStatus] = useState<Status | 'checking'>('checking')

  useEffect(() => {
    let active = true
    getApiStatus().then((result) => {
      if (active) setStatus(result)
    })
    return () => {
      active = false
    }
  }, [])

  const label = {
    checking: t.apiStatus.unknown,
    up: t.apiStatus.online,
    down: t.apiStatus.offline,
  }[status]
  return (
    <AppText variant="muted" accessibilityLiveRegion="polite">
      {label}
    </AppText>
  )
}
