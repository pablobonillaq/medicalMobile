import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { type Locale } from './config'
import { en } from './dictionaries/en'
import { es } from './dictionaries/es'
import { deviceLocale, I18nProvider, useI18n } from './i18n'

const i18nHook = (initialLocale?: Locale, onLocaleChange?: (locale: Locale) => void) =>
  renderHook(() => useI18n(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider initialLocale={initialLocale} onLocaleChange={onLocaleChange}>
        {children}
      </I18nProvider>
    ),
  })

const deviceLanguage = (locale: string) =>
  jest
    .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
    .mockReturnValue({ locale } as Intl.ResolvedDateTimeFormatOptions)

describe('deviceLocale', () => {
  it("uses the phone's language when the app has it, and Spanish otherwise", () => {
    deviceLanguage('en-GB')
    expect(deviceLocale()).toBe('en')

    deviceLanguage('es-MX')
    expect(deviceLocale()).toBe('es')

    deviceLanguage('fr-FR')
    expect(deviceLocale()).toBe('es')
  })
})

describe('I18nProvider', () => {
  it("starts in the phone's language, and changes it", async () => {
    deviceLanguage('en-US')
    const { result } = await i18nHook()
    expect(result.current.locale).toBe('en')
    expect(result.current.t).toBe(en)

    await act(() => result.current.setLocale('es'))

    expect(result.current).toMatchObject({ locale: 'es', t: es })
  })

  it('can start in a given language', async () => {
    const { result } = await i18nHook('es')
    expect(result.current.t.theme.legend).toBe('Tema')
  })

  it('passes each new language on, to keep it', async () => {
    const onLocaleChange = jest.fn()
    const { result } = await i18nHook('es', onLocaleChange)

    await act(() => result.current.setLocale('en'))

    expect(onLocaleChange).toHaveBeenCalledWith('en')
  })

  it('is only available inside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})

    await expect(renderHook(() => useI18n())).rejects.toThrow(
      'useI18n must be used inside I18nProvider',
    )
  })
})
