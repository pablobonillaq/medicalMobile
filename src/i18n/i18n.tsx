import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { type Locale } from './config'
import { en } from './dictionaries/en'
import { es, type Dictionary } from './dictionaries/es'
import { pickLocale } from './negotiate'

const dictionaries: Record<Locale, Dictionary> = { es, en }

// The phone's language ("es-MX" gives "es"), or Spanish when the app has no texts in it
export const deviceLocale = (): Locale =>
  pickLocale(undefined, Intl.DateTimeFormat().resolvedOptions().locale)

type I18n = {
  locale: Locale
  setLocale: (locale: Locale) => void
  // The texts in that language, with the same keys as medical-web
  t: Dictionary
}

const I18nContext = createContext<I18n | null>(null)

type I18nProviderProps = {
  children: ReactNode
  initialLocale?: Locale
  // Called with each new language, to keep it (App saves it on the phone)
  onLocaleChange?: (locale: Locale) => void
}

export function I18nProvider({
  children,
  initialLocale = deviceLocale(),
  onLocaleChange,
}: I18nProviderProps) {
  const [locale, setLocale] = useState<Locale>(initialLocale)
  const i18n = useMemo(
    () => ({
      locale,
      setLocale: (next: Locale) => {
        setLocale(next)
        onLocaleChange?.(next)
      },
      t: dictionaries[locale],
    }),
    [locale, onLocaleChange],
  )
  return <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const i18n = useContext(I18nContext)
  if (!i18n) throw new Error('useI18n must be used inside I18nProvider')
  return i18n
}
