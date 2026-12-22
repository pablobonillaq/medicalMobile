import { testPatient } from '@mocks/handlers'
import { server } from '@mocks/node'
import { testAccessLog, testProfile } from '@mocks/patients'
import { NavigationContainer } from '@react-navigation/native'
import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { TextInput } from 'react-native'
import type { Role } from '@/auth/types'
import { AccountNavigator } from '@/navigation/account-navigator'
import { renderWithProviders } from '@/test/render'

// Signed in, as the patient of the fake API unless another role is asked for
const signedIn = (role: Role = 'patient') => ({
  session: {
    user: { ...testPatient.user, role },
    expiresAt: '2030-01-01T00:00:00.000Z',
    expiry: 'none' as const,
    restoring: false,
    signingIn: false,
    signInError: null,
    signingUp: false,
    signUpError: null,
  },
})

const renderAccount = (role?: Role) =>
  renderWithProviders(
    <NavigationContainer>
      <AccountNavigator />
    </NavigationContainer>,
    { state: signedIn(role) },
  )

const openProfile = async () => {
  await renderAccount()
  await fireEvent.press(screen.getByTestId('account-profile'))
  return screen.findByDisplayValue('Ana')
}

const openAccessLog = async () => {
  await openProfile()
  await fireEvent.press(screen.getByTestId('profile-access-log'))
}

describe('ProfileScreen', () => {
  it('opens from the account of a patient only', async () => {
    await renderAccount('doctor')

    expect(screen.queryByTestId('account-profile')).not.toBeOnTheScreen()
  })

  it('shows the profile the API has, with the 10 digits of the phone', async () => {
    await openProfile()

    expect(screen.getByLabelText('Apellidos')).toHaveDisplayValue('López')
    expect(screen.getByLabelText('Fecha de nacimiento')).toHaveDisplayValue('1990-05-21')
    expect(screen.getByLabelText('Teléfono celular')).toHaveDisplayValue('5512345678')
    expect(screen.getByLabelText('Correo para recordatorios')).toHaveProp(
      'accessibilityHint',
      'Déjalo vacío para recibirlos en el correo de tu cuenta: ana@test.com.',
    )
    expect(screen.getByTestId('profile-email-reminders')).toHaveProp('value', true)
    expect(screen.getByTestId('profile-whatsapp-reminders')).toHaveProp('value', false)
  })

  it('checks the fields before sending, and moves the focus to the first wrong one', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus')
    await openProfile()

    await fireEvent.changeText(screen.getByLabelText('Nombre'), ' ')
    await fireEvent.changeText(screen.getByLabelText('Correo para recordatorios'), 'ana@')
    await fireEvent.press(screen.getByTestId('profile-submit'))

    expect(screen.getByText('Escribe tu nombre.')).toBeOnTheScreen()
    expect(
      screen.getByText('Escribe un correo válido, como nombre@ejemplo.com, o déjalo vacío.'),
    ).toBeOnTheScreen()
    expect(focus).toHaveBeenCalled()
  })

  it('goes to the next field from the keyboard', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus')
    await openProfile()

    await fireEvent(screen.getByLabelText('Nombre'), 'submitEditing')
    await fireEvent(screen.getByLabelText('Correo para recordatorios'), 'submitEditing')

    expect(focus).toHaveBeenCalledTimes(1)
  })

  it('saves the changes, and shows the profile the API gives back', async () => {
    let sent: unknown
    server.use(
      http.patch('*/patients/:id', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({
          patient: { ...testProfile, lastName: 'López Ruiz', whatsappOptIn: true, updatedAt: 'x' },
        })
      }),
    )
    await openProfile()

    await fireEvent.changeText(screen.getByLabelText('Apellidos'), ' López Ruiz ')
    await fireEvent(screen.getByTestId('profile-whatsapp-reminders'), 'valueChange', true)
    await fireEvent.press(screen.getByTestId('profile-submit'))

    expect(await screen.findByText('Guardamos tus cambios.')).toBeOnTheScreen()
    expect(sent).toEqual({
      firstName: 'Ana',
      lastName: 'López Ruiz',
      birthDate: '1990-05-21',
      phone: '5512345678',
      contactEmail: null,
      emailRemindersOptIn: true,
      whatsappOptIn: true,
    })
    expect(screen.getByLabelText('Apellidos')).toHaveDisplayValue('López Ruiz')
    expect(screen.getByTestId('profile-whatsapp-reminders')).toHaveProp('value', true)
  })

  it('explains why the changes were not saved', async () => {
    server.use(http.patch('*/patients/:id', () => HttpResponse.json({}, { status: 400 })))
    await openProfile()

    await fireEvent(screen.getByTestId('profile-email-reminders'), 'valueChange', false)
    await fireEvent.press(screen.getByTestId('profile-submit'))

    expect(await screen.findByText('No pudimos guardar tus cambios')).toBeOnTheScreen()
    expect(screen.getByText('Revisa tus datos e inténtalo de nuevo.')).toBeOnTheScreen()
    expect(screen.queryByText('Guardamos tus cambios.')).not.toBeOnTheScreen()
  })

  it('says when the profile cannot be read, and reads it again', async () => {
    server.use(http.get('*/patients/me', () => HttpResponse.json({}, { status: 500 })))
    await renderAccount()
    await fireEvent.press(screen.getByTestId('account-profile'))

    expect(await screen.findByText('No pudimos cargar tu perfil')).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByDisplayValue('Ana')).toBeOnTheScreen()
  })

  it('reads it again when pulled down, and leaves the hint without an email when there is none', async () => {
    await openProfile()
    server.use(
      http.get('*/patients/me', () =>
        HttpResponse.json({ patient: { ...testProfile, email: null, updatedAt: 'y' } }),
      ),
    )

    await fireEvent(screen.getByTestId('profile-screen'), 'refresh')

    await waitFor(() =>
      expect(screen.getByLabelText('Correo para recordatorios')).toHaveProp(
        'accessibilityHint',
        'Déjalo vacío para recibirlos en el correo de tu cuenta: .',
      ),
    )
  })
})

describe('AccessLogScreen', () => {
  it('shows who opened the record, when and what they did, the latest first', async () => {
    await openAccessLog()

    expect(await screen.findByText('Ana Garay · Médico')).toBeOnTheScreen()
    expect(screen.getByText('20 nov 2026, 10:05')).toBeOnTheScreen()
    expect(screen.getByText('Consultó tu historial médico')).toBeOnTheScreen()
    expect(screen.getByText('Recepción')).toBeOnTheScreen()
    expect(screen.getByText('Intentó abrir una nota clínica sin permiso')).toBeOnTheScreen()
    expect(screen.getByText('Horas de la Ciudad de México.')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Más antiguos' })).not.toBeOnTheScreen()
  })

  it('says when nobody opened it yet', async () => {
    server.use(
      http.get('*/patients/me/access-log', () =>
        HttpResponse.json({ ...testAccessLog, entries: [], total: 0 }),
      ),
    )
    await openAccessLog()

    expect(
      await screen.findByText('Nadie del personal ha abierto tu expediente todavía.'),
    ).toBeOnTheScreen()
  })

  it('reads the older ones a page at a time', async () => {
    server.use(
      http.get('*/patients/me/access-log', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        return HttpResponse.json({
          ...testAccessLog,
          entries:
            page === 1
              ? testAccessLog.entries
              : [
                  {
                    ...testAccessLog.entries[0],
                    id: 'older',
                    actor: { role: 'admin', name: null },
                  },
                ],
          page,
          total: 3,
        })
      }),
    )
    await openAccessLog()

    await fireEvent.press(await screen.findByRole('button', { name: 'Más antiguos' }))

    expect(await screen.findByText('Administración')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Más antiguos' })).not.toBeOnTheScreen()
  })

  it('says when it cannot be read, tries again, and reads it again when pulled down', async () => {
    server.use(http.get('*/patients/me/access-log', () => HttpResponse.json({}, { status: 500 })))
    await openAccessLog()

    expect(await screen.findByText('No pudimos cargar los accesos')).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Ana Garay · Médico')).toBeOnTheScreen()

    server.use(
      http.get('*/patients/me/access-log', () =>
        HttpResponse.json({ ...testAccessLog, entries: [testAccessLog.entries[1]], total: 1 }),
      ),
    )
    await fireEvent(screen.getByTestId('access-log-screen'), 'refresh')
    expect(await screen.findByText('Recepción')).toBeOnTheScreen()
  })
})
