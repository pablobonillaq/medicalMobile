import { createAsyncStorage } from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { isLocale, type Locale } from '@/i18n/config'
import { THEME_PREFERENCES, type ThemePreference } from '@/theme/theme'

// The theme and the language chosen in Settings, kept on the phone between launches. Nothing
// secret goes here: the session token will go to the Keychain or the Keystore
export const preferencesStorage = createAsyncStorage('preferences')

export type Preferences = { theme?: ThemePreference; locale?: Locale }

const isThemePreference = (value: unknown): value is ThemePreference =>
  THEME_PREFERENCES.includes(value as ThemePreference)

// What was chosen before. A value the app no longer knows is left out, and so is everything when
// the storage cannot be read: then the app starts as on its first launch, with the phone's ones
export async function loadPreferences(): Promise<Preferences> {
  try {
    const { theme, locale } = await preferencesStorage.getMany(['theme', 'locale'])
    return {
      theme: isThemePreference(theme) ? theme : undefined,
      locale: isLocale(locale) ? locale : undefined,
    }
  } catch {
    return {}
  }
}

// The choice applies at once anyway: if it cannot be written, it is only not kept for next time
export async function savePreference<Key extends keyof Preferences>(
  key: Key,
  value: NonNullable<Preferences[Key]>,
) {
  try {
    await preferencesStorage.setItem(key, value)
  } catch {}
}

// The saved preferences, or undefined while they are read (a few milliseconds, at launch)
export function useSavedPreferences(): Preferences | undefined {
  const [preferences, setPreferences] = useState<Preferences>()
  useEffect(() => {
    loadPreferences().then(setPreferences)
  }, [])
  return preferences
}
