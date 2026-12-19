import { testPatient } from '@mocks/handlers'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { fireEvent, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { TextInput } from 'react-native'
import { readSession } from '@/auth/session-storage'
import { localToday } from '@/screens/register-screen'
import { renderWithProviders } from '@/test/render'
import { AccountNavigator } from './account-navigator'

// The saved session was already read at launch, and nobody is signed in
const signedOut = {
  session: {
    user: null,
    expiresAt: null,
    expiry: 'none' as const,
    restoring: false,
    signingIn: false,
    signInError: null,
    signingUp: false,
    signUpError: null,
  },
}

const renderAccount = (state: Partial<typeof signedOut> = signedOut) =>
  renderWithProviders(
    <NavigationContainer>
      <AccountNavigator />
    </NavigationContainer>,
    { state },
  )

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text)

const signInButton = () => screen.getByRole('button', { name: 'Iniciar sesión' })

describe('AccountNavigator', () => {
  it('waits while the saved session is read', async () => {
    await renderAccount({ session: { ...signedOut.session, restoring: true } })

    expect(screen.getByText('Revisando tu sesión…')).toBeOnTheScreen()
  })

  describe('signing in', () => {
    it('checks the fields before sending, and moves the focus to the first wrong one', async () => {
      const focus = jest.spyOn(TextInput.prototype, 'focus')
      await renderAccount()

      await fireEvent.press(signInButton())

      expect(screen.getByText('Escribe tu correo electrónico.')).toBeOnTheScreen()
      expect(screen.getByText('Escribe tu contraseña.')).toBeOnTheScreen()
      expect(focus).toHaveBeenCalled()
    })

    it('moves the focus to the password when only the password is wrong', async () => {
      await renderAccount()
      await type('Correo electrónico', testPatient.user.email)

      await fireEvent.press(signInButton())

      expect(screen.queryByText('Escribe tu correo electrónico.')).not.toBeOnTheScreen()
      expect(screen.getByText('Escribe tu contraseña.')).toBeOnTheScreen()
    })

    it('explains why the API did not start the session', async () => {
      await renderAccount()
      await type('Correo electrónico', testPatient.user.email)
      await type('Contraseña', 'wrong-password')

      await fireEvent(screen.getByLabelText('Contraseña'), 'submitEditing')

      expect(await screen.findByText('No pudimos iniciar tu sesión')).toBeOnTheScreen()
      expect(
        screen.getByText('El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.'),
      ).toBeOnTheScreen()
    })

    it('sends staff accounts to the website', async () => {
      server.use(
        http.post('*/auth/token', () =>
          HttpResponse.json({
            user: { id: 'user-9', email: 'recepcion@test.com', role: 'employee' },
            token: 'staff.session.token',
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          }),
        ),
      )
      await renderAccount()
      await type('Correo electrónico', 'recepcion@test.com')
      await type('Contraseña', testPatient.password)

      await fireEvent.press(signInButton())

      expect(
        await screen.findByText(
          'Tu cuenta es del personal de la clínica, y la app es para pacientes y médicos. Úsala en el sitio web de la clínica.',
        ),
      ).toBeOnTheScreen()
    })

    it('says that the session ended, when it did', async () => {
      await renderAccount({ session: { ...signedOut.session, expiry: 'expired' as never } })

      expect(
        screen.getByText('Tu sesión terminó. Inicia sesión de nuevo para continuar.'),
      ).toBeOnTheScreen()
    })

    it('sends once, even if the keyboard asks again while signing in', async () => {
      let requests = 0
      server.use(
        http.post('*/auth/token', () => {
          requests += 1
          return HttpResponse.json({}, { status: 500 })
        }),
      )
      await renderAccount({ session: { ...signedOut.session, signingIn: true } })
      await type('Correo electrónico', testPatient.user.email)
      await type('Contraseña', testPatient.password)

      await fireEvent(screen.getByLabelText('Contraseña'), 'submitEditing')

      expect(requests).toBe(0)
    })

    it('opens the account once signed in, and goes back to signing in after signing out', async () => {
      await renderAccount()
      await type('Correo electrónico', testPatient.user.email)
      await fireEvent(screen.getByLabelText('Correo electrónico'), 'submitEditing')
      await type('Contraseña', testPatient.password)

      await fireEvent.press(signInButton())

      expect(await screen.findByRole('header', { name: 'Mi cuenta' })).toBeOnTheScreen()
      expect(screen.getByText(`Sesión iniciada como ${testPatient.user.email}`)).toBeOnTheScreen()

      await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sesión' }))

      expect(await screen.findByRole('header', { name: 'Iniciar sesión' })).toBeOnTheScreen()
      expect(await readSession()).toBeNull()
    })
  })

  describe('creating an account', () => {
    const fillIn = async (email = 'luz@test.com') => {
      await type('Nombre', 'Luz')
      await type('Apellidos', 'Méndez')
      await type('Fecha de nacimiento', '1990-05-21')
      await type('Teléfono celular', '55 1234 5678')
      await type('Correo electrónico', email)
      await type('Contraseña', testPatient.password)
    }

    const openRegister = async () => {
      await renderAccount()
      await fireEvent.press(screen.getByRole('button', { name: 'Crea una cuenta de paciente' }))
      expect(await screen.findByRole('header', { name: 'Crear cuenta' })).toBeOnTheScreen()
    }

    const createAccount = () =>
      fireEvent.press(screen.getByRole('button', { name: 'Crear cuenta' }))

    it('checks the fields with the rules of the API before sending', async () => {
      await openRegister()
      await type('Fecha de nacimiento', '2999-01-01')
      await type('Teléfono celular', '123')

      await createAccount()

      expect(screen.getByText('Escribe tu nombre.')).toBeOnTheScreen()
      expect(
        screen.getByText('La fecha de nacimiento no puede ser posterior a hoy.'),
      ).toBeOnTheScreen()
      expect(screen.getByText('Escribe un celular de México con 10 dígitos.')).toBeOnTheScreen()
    })

    it('creates the account with the reminders chosen, and signs in with it', async () => {
      let sent: unknown
      server.use(
        http.post('*/auth/register', async ({ request }) => {
          sent = await request.json()
          return HttpResponse.json({ patient: {} }, { status: 201 })
        }),
        http.post('*/auth/token', () =>
          HttpResponse.json({
            user: { id: 'user-2', email: 'luz@test.com', role: 'patient' },
            token: 'another.session.token',
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          }),
        ),
      )
      await openRegister()
      await fillIn()
      await fireEvent(screen.getByLabelText('Nombre'), 'submitEditing')
      await fireEvent(
        screen.getByRole('switch', { name: 'Quiero recibir recordatorios por correo' }),
        'valueChange',
        true,
      )

      await createAccount()

      expect(await screen.findByText('Sesión iniciada como luz@test.com')).toBeOnTheScreen()
      expect(sent).toMatchObject({
        firstName: 'Luz',
        phone: '5512345678',
        emailRemindersOptIn: true,
        whatsappOptIn: false,
      })
    })

    it('sends to signing in when the account was made but the session did not start', async () => {
      server.use(http.post('*/auth/token', () => HttpResponse.json({}, { status: 500 })))
      await openRegister()
      await fillIn()
      await fireEvent(
        screen.getByRole('switch', { name: 'Quiero recibir recordatorios por WhatsApp' }),
        'valueChange',
        true,
      )

      await createAccount()

      expect(
        await screen.findByText(
          'Tu cuenta quedó creada. Inicia sesión con tu correo y tu contraseña.',
        ),
      ).toBeOnTheScreen()
    })

    it('explains why the API did not create it', async () => {
      await openRegister()
      await fillIn(testPatient.user.email)

      await createAccount()

      expect(await screen.findByText('No pudimos crear tu cuenta')).toBeOnTheScreen()
    })

    it('goes back to signing in', async () => {
      await openRegister()

      await fireEvent.press(screen.getByRole('button', { name: 'Inicia sesión' }))

      expect(await screen.findByRole('header', { name: 'Iniciar sesión' })).toBeOnTheScreen()
    })
  })
})

describe('localToday', () => {
  it("writes the phone's date as the field does", () => {
    expect(localToday(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(localToday(new Date(2026, 11, 16))).toBe('2026-12-16')
  })
})
