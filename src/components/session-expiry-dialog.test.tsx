import { fireEvent, screen } from '@testing-library/react-native'
import { readSession, saveSession } from '@/auth/session-storage'
import { selectExpiryStatus, selectSessionUser } from '@/store/session-slice'
import { renderWithProviders } from '@/test/render'
import { SessionExpiryDialog } from './session-expiry-dialog'

// A session that ends at 11:00 local time, with its warning open
const expiresAt = new Date(2026, 11, 18, 11, 0).toISOString()
const session = (expiry: 'warning' | 'none') => ({
  session: {
    user: { id: 'user-1', email: 'ana@test.com', role: 'patient' as const },
    expiresAt,
    expiry,
    restoring: false,
    signingIn: false,
    signInError: null,
    signingUp: false,
    signUpError: null,
  },
})

describe('SessionExpiryDialog', () => {
  it('says at what time the session ends', async () => {
    await renderWithProviders(<SessionExpiryDialog onSignInAgain={jest.fn()} />, {
      state: session('warning'),
    })

    expect(screen.getByText('Tu sesión está por terminar')).toBeOnTheScreen()
    expect(screen.getByText(/se cierra a las 11:00/)).toBeOnTheScreen()
  })

  it('in the language of the app', async () => {
    await renderWithProviders(<SessionExpiryDialog onSignInAgain={jest.fn()} />, {
      state: session('warning'),
      locale: 'en',
    })

    expect(screen.getByText(/11:00\s?AM/)).toBeOnTheScreen()
  })

  it('closes, and the person keeps going', async () => {
    const { store } = await renderWithProviders(<SessionExpiryDialog onSignInAgain={jest.fn()} />, {
      state: session('warning'),
    })

    await fireEvent.press(screen.getByRole('button', { name: 'Seguir aquí' }))

    expect(selectExpiryStatus(store.getState())).toBe('dismissed')
    expect(screen.queryByText('Tu sesión está por terminar')).not.toBeOnTheScreen()
  })

  it("closes with Android's back button too", async () => {
    const { store } = await renderWithProviders(<SessionExpiryDialog onSignInAgain={jest.fn()} />, {
      state: session('warning'),
    })

    await fireEvent(screen.getByTestId('session-expiry-dialog'), 'requestClose')

    expect(selectExpiryStatus(store.getState())).toBe('dismissed')
  })

  it('signs out, to sign in again', async () => {
    await saveSession({ ...session('warning').session, token: 'header.payload.signature' })
    const onSignInAgain = jest.fn()
    const { store } = await renderWithProviders(
      <SessionExpiryDialog onSignInAgain={onSignInAgain} />,
      { state: session('warning') },
    )

    await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión de nuevo' }))

    expect(selectSessionUser(store.getState())).toBeNull()
    expect(await readSession()).toBeNull()
    expect(onSignInAgain).toHaveBeenCalled()
  })

  it('stays hidden while the session has time', async () => {
    await renderWithProviders(<SessionExpiryDialog onSignInAgain={jest.fn()} />, {
      state: session('none'),
    })

    expect(screen.queryByText('Tu sesión está por terminar')).not.toBeOnTheScreen()
  })
})
