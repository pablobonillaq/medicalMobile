import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { testPatient } from '@mocks/handlers'
import { saveSession } from '@/auth/session-storage'
import { expiryWarned, sessionExpired } from '@/store/session-slice'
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

  it('takes the person to the Account tab when the session ends, wherever they are', async () => {
    const { store } = await renderWithProviders(<AppNavigator />, { state: online })

    await act(() => store.dispatch(sessionExpired()))

    expect(screen.getByRole('button', { name: 'Cuenta, pestaña 2 de 3' })).toBeSelected()
    expect(
      await screen.findByText('Tu sesión terminó. Inicia sesión de nuevo para continuar.'),
    ).toBeOnTheScreen()
  })

  it('warns before the session ends, and goes to sign in again from the warning', async () => {
    await saveSession({
      token: testPatient.token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: testPatient.user,
    })
    const { store } = await renderWithProviders(<AppNavigator />, { state: online })
    // The saved session is read at launch: a patient's, with the Appointments tab
    expect(await screen.findByRole('button', { name: 'Citas, pestaña 2 de 4' })).toBeOnTheScreen()

    await act(() => store.dispatch(expiryWarned()))
    await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión de nuevo' }))

    expect(screen.getByRole('button', { name: 'Cuenta, pestaña 2 de 3' })).toBeSelected()
    expect(await screen.findByLabelText('Correo electrónico')).toBeOnTheScreen()
  })

  it('gives a patient the Appointments tab, and takes it away with the session', async () => {
    await saveSession({
      token: testPatient.token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: testPatient.user,
    })
    const { store } = await renderWithProviders(<AppNavigator />, { state: online })

    await fireEvent.press(await screen.findByRole('button', { name: 'Citas, pestaña 2 de 4' }))
    expect(await screen.findByRole('header', { name: 'Mis citas' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Ajustes, pestaña 4 de 4' })).toBeOnTheScreen()

    await act(() => store.dispatch(sessionExpired()))

    expect(screen.queryByRole('button', { name: /^Citas/ })).not.toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Cuenta, pestaña 2 de 3' })).toBeSelected()
  })

  it('takes a visitor from the home screen to creating an account or signing in', async () => {
    await renderWithProviders(<AppNavigator />, { state: online })
    expect(await screen.findByRole('header', { name: '¿Eres paciente?' })).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(await screen.findByLabelText('Fecha de nacimiento')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Inicio, pestaña 1 de 3' }))
    await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(screen.getByRole('button', { name: 'Cuenta, pestaña 2 de 3' })).toBeSelected()
    expect(await screen.findByLabelText('Correo electrónico')).toBeOnTheScreen()
  })

  it('shows signed-in people no way to sign in from the home screen', async () => {
    await saveSession({
      token: testPatient.token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: testPatient.user,
    })
    await renderWithProviders(<AppNavigator />, { state: online })

    await waitFor(() =>
      expect(screen.queryByRole('header', { name: '¿Eres paciente?' })).not.toBeOnTheScreen(),
    )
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
