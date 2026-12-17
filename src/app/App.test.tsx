import { fireEvent, render, screen } from '@testing-library/react-native'
import { useColorScheme } from 'react-native'
import { loadPreferences, savePreference } from '@/preferences/preferences'
import { colors } from '@/theme/tokens'
import { App } from './App'

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}))
jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
  locale: 'es-MX',
} as Intl.ResolvedDateTimeFormatOptions)

describe('App', () => {
  it("opens on the first launch in the phone's language and theme", async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')

    await render(<App />)

    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('follows a phone in the light theme too', async () => {
    jest.mocked(useColorScheme).mockReturnValue('light')

    await render(<App />)

    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.light.foreground,
    })
  })

  it('opens with the theme and the language chosen before', async () => {
    jest.mocked(useColorScheme).mockReturnValue('light')
    await savePreference('theme', 'dark')
    await savePreference('locale', 'en')

    await render(<App />)

    expect(await screen.findByText('Service available')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Clinic' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('keeps what is chosen in Settings for the next launch', async () => {
    await render(<App />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Ajustes, pestaña 3 de 3' }))

    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }))

    expect(await loadPreferences()).toEqual({ theme: 'dark', locale: 'en' })
  })
})
