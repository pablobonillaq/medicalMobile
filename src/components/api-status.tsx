import { useEffect, useState } from 'react'
import { StyleSheet, Text, useColorScheme } from 'react-native'
import { getApiStatus, type ApiStatus as Status } from '@/api/health'

const LABELS: Record<Status | 'checking', string> = {
  checking: 'Comprobando el servicio…',
  up: 'Servicio disponible',
  down: 'Servicio no disponible',
}

// Whether the app can reach the API, checked once when it opens. On Android, screen readers
// announce the answer when it arrives (accessibilityLiveRegion)
export function ApiStatus() {
  const dark = useColorScheme() === 'dark'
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

  return (
    <Text accessibilityLiveRegion="polite" style={[styles.text, dark && styles.textDark]}>
      {LABELS[status]}
    </Text>
  )
}

const styles = StyleSheet.create({
  // The contrast of the web's muted text: 4.5:1 or more on each theme's background
  text: { fontSize: 16, color: '#4b5563' },
  textDark: { color: '#9ca3af' },
})
