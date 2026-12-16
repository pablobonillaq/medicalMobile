import { ApiStatus } from '@/components/api-status'
import { AppText } from '@/components/ui/app-text'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'

// The first screen: the clinic, and whether the service can be reached
export function HomeScreen() {
  const { t } = useI18n()

  return (
    <Screen>
      <AppText variant="title">{t.metadata.siteName}</AppText>
      <AppText variant="muted">{t.metadata.description}</AppText>
      <ApiStatus />
    </Screen>
  )
}
