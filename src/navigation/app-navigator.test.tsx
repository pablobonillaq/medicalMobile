import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '@/test/render'
import { colors } from '@/theme/tokens'
import { AppNavigator, navigationTheme } from './app-navigator'

// The saga is not running: the status of the API is given
const online = { apiStatus: { status: 'online' as const, checking: false } }

describe('AppNavigator', () => {
  it('opens on the home screen, and goes to the settings from the tab bar', async () => {
    await renderWithProviders(<AppNavigator />, { state: online })

    expect(screen.getByRole('button', { name: 'Inicio, pestaña 1 de 3' })).toBeSelected()
    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Ajustes, pestaña 3 de 3' }))

    expect(screen.getByRole('button', { name: 'Ajustes, pestaña 3 de 3' })).toBeSelected()
    expect(screen.getByRole('header', { name: 'Ajustes' })).toBeOnTheScreen()
  })

  it('names the tabs in the language chosen', async () => {
    await renderWithProviders(<AppNavigator />, { state: online, locale: 'en' })

    expect(screen.getByRole('button', { name: 'Home, tab, 1 of 3' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Settings, tab, 3 of 3' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Account, tab, 2 of 3' })).toBeOnTheScreen()
  })
})

describe('navigationTheme', () => {
  it("gives React Navigation the colors of the app's theme", () => {
    expect(navigationTheme('light', colors.light)).toMatchObject({
      dark: false,
      colors: {
        primary: colors.light.primary,
        background: colors.light.background,
        card: colors.light.surface,
        text: colors.light.foreground,
        border: colors.light.border,
        notification: colors.light.danger,
      },
    })
    expect(navigationTheme('dark', colors.dark)).toMatchObject({
      dark: true,
      colors: { background: colors.dark.background, card: colors.dark.surface },
    })
  })
})
