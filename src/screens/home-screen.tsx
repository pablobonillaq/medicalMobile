import { ApiStatus } from '@/components/api-status'
import { AppText } from '@/components/ui/app-text'
import { Card } from '@/components/ui/card'
import { ChoiceGroup } from '@/components/ui/choice-group'
import { Screen } from '@/components/ui/screen'
import { LOCALE_NAMES, LOCALES } from '@/i18n/config'
import { useI18n } from '@/i18n/i18n'
import { THEME_PREFERENCES, useTheme } from '@/theme/theme'

// The first screen: the clinic, whether the service can be reached, and the theme and language
export function HomeScreen() {
  const { t, locale, setLocale } = useI18n()
  const { preference, setPreference } = useTheme()

  return (
    <Screen>
      <AppText variant="title">{t.metadata.siteName}</AppText>
      <AppText variant="muted">{t.metadata.description}</AppText>
      <ApiStatus />
      <Card>
        <ChoiceGroup
          label={t.theme.legend}
          value={preference}
          onChange={setPreference}
          options={THEME_PREFERENCES.map((value) => ({ value, label: t.theme[value] }))}
        />
        {/* Each language named in itself, and read by screen readers in that language */}
        <ChoiceGroup
          label={t.language.label}
          value={locale}
          onChange={setLocale}
          options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value], lang: value }))}
        />
      </Card>
    </Screen>
  )
}
