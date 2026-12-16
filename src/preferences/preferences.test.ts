import { renderHook, waitFor } from '@testing-library/react-native'
import {
  loadPreferences,
  preferencesStorage,
  savePreference,
  useSavedPreferences,
} from './preferences'

describe('loadPreferences', () => {
  it('finds nothing on the first launch', async () => {
    expect(await loadPreferences()).toEqual({ theme: undefined, locale: undefined })
  })

  it('reads the theme and the language saved', async () => {
    await savePreference('theme', 'dark')
    await savePreference('locale', 'en')

    expect(await loadPreferences()).toEqual({ theme: 'dark', locale: 'en' })
  })

  it('leaves out values the app does not know', async () => {
    await preferencesStorage.setMany({ theme: 'sepia', locale: 'fr' })

    expect(await loadPreferences()).toEqual({ theme: undefined, locale: undefined })
  })

  it('starts as on the first launch when the storage cannot be read', async () => {
    jest.spyOn(preferencesStorage, 'getMany').mockRejectedValueOnce(new Error('Disk error'))

    expect(await loadPreferences()).toEqual({})
  })
})

describe('savePreference', () => {
  it('does not fail when the storage cannot be written', async () => {
    jest.spyOn(preferencesStorage, 'setItem').mockRejectedValueOnce(new Error('Disk full'))

    await expect(savePreference('theme', 'dark')).resolves.toBeUndefined()
    expect(await loadPreferences()).toEqual({ theme: undefined, locale: undefined })
  })
})

describe('useSavedPreferences', () => {
  it('gives the preferences once they are read', async () => {
    await savePreference('locale', 'en')

    const { result } = await renderHook(() => useSavedPreferences())

    await waitFor(() => expect(result.current).toEqual({ theme: undefined, locale: 'en' }))
  })
})
