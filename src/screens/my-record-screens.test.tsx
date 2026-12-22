import { testPatient } from '@mocks/handlers'
import { testAttachmentPage, testAttachments, testMedicalHistory } from '@mocks/medical-records'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { viewDocument } from '@react-native-documents/viewer'
import { fireEvent, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { AccountNavigator } from '@/navigation/account-navigator'
import { renderWithProviders } from '@/test/render'

// Signed in as the patient of the fake API
const signedIn = {
  session: {
    user: testPatient.user,
    expiresAt: '2030-01-01T00:00:00.000Z',
    expiry: 'none' as const,
    restoring: false,
    signingIn: false,
    signInError: null,
    signingUp: false,
    signUpError: null,
  },
}

// From the account, to the profile, to one part of the record
const openFromProfile = async (testID: string, locale: 'es' | 'en' = 'es') => {
  await renderWithProviders(
    <NavigationContainer>
      <AccountNavigator />
    </NavigationContainer>,
    { state: signedIn, locale },
  )
  await fireEvent.press(screen.getByTestId('account-profile'))
  await fireEvent.press(await screen.findByTestId(testID))
}

const [labResult, ultrasound] = testAttachments

describe('MedicalHistoryScreen', () => {
  it('shows what the doctor recorded, and what is not recorded yet', async () => {
    await openFromProfile('profile-medical-history')

    expect(await screen.findByText('O+')).toBeOnTheScreen()
    expect(
      screen.getByText('Actualizados el viernes, 20 de noviembre de 2026 por Ana Garay.'),
    ).toBeOnTheScreen()
    expect(screen.getByText('Polen')).toBeOnTheScreen()
    expect(screen.getByText('Diabetes tipo 2 (madre)')).toBeOnTheScreen()
    expect(screen.getAllByText('Sin registrar')).toHaveLength(2)
  })

  it('says when it was changed by staff with no name to show', async () => {
    server.use(
      http.get('*/patients/:id/medical-history', () =>
        HttpResponse.json({
          medicalHistory: {
            ...testMedicalHistory,
            bloodType: null,
            updatedBy: { userId: 'u', name: null },
          },
        }),
      ),
    )
    await openFromProfile('profile-medical-history')

    expect(
      await screen.findByText('Actualizados el viernes, 20 de noviembre de 2026.'),
    ).toBeOnTheScreen()
    expect(screen.getAllByText('Sin registrar')).toHaveLength(3)
  })

  it('says when nothing has been recorded yet', async () => {
    server.use(
      http.get('*/patients/:id/medical-history', () => HttpResponse.json({ medicalHistory: null })),
    )
    await openFromProfile('profile-medical-history')

    expect(await screen.findByText('Todavía no hay antecedentes registrados.')).toBeOnTheScreen()
  })

  it('says when it cannot be read, tries again, and reads it again when pulled down', async () => {
    server.use(
      http.get('*/patients/:id/medical-history', () => HttpResponse.json({}, { status: 500 })),
    )
    await openFromProfile('profile-medical-history')

    expect(await screen.findByText('No pudimos cargar tus antecedentes')).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Polen')).toBeOnTheScreen()

    server.use(
      http.get('*/patients/:id/medical-history', () =>
        HttpResponse.json({ medicalHistory: { ...testMedicalHistory, allergies: 'Penicilina' } }),
      ),
    )
    await fireEvent(screen.getByTestId('medical-history-screen'), 'refresh')
    expect(await screen.findByText('Penicilina')).toBeOnTheScreen()
  })
})

describe('MyFilesScreen', () => {
  it('shows each file with what it is, who uploaded it and whether it was reviewed', async () => {
    await openFromProfile('profile-files')

    expect(await screen.findByText('biometria.pdf')).toBeOnTheScreen()
    expect(
      screen.getByText('Resultado de laboratorio · 245 kB · miércoles, 2 de diciembre de 2026'),
    ).toBeOnTheScreen()
    expect(screen.getByText('Subido por Paciente')).toBeOnTheScreen()
    expect(screen.getByText('Biometría hemática de noviembre')).toBeOnTheScreen()
    expect(screen.getByText('Por revisar')).toBeOnTheScreen()
    expect(screen.getByText('Subido por Luis Ruiz')).toBeOnTheScreen()
    expect(screen.getByText('Revisado')).toBeOnTheScreen()
    expect(
      screen.getByRole('button', { name: 'Abrir ultrasonido-abdominal.png' }),
    ).toBeOnTheScreen()
  })

  it('opens a file in the phone’s viewer', async () => {
    await openFromProfile('profile-files')

    await fireEvent.press(await screen.findByRole('button', { name: 'Abrir biometria.pdf' }))

    expect(viewDocument).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: 'application/pdf', headerTitle: 'biometria.pdf' }),
    )
    expect(screen.queryByText('No pudimos abrir el archivo')).not.toBeOnTheScreen()
  })

  it('says why a file did not open', async () => {
    jest
      .mocked(viewDocument)
      .mockRejectedValueOnce(
        Object.assign(new Error('No app'), { code: 'UNABLE_TO_OPEN_FILE_TYPE' }),
      )
    await openFromProfile('profile-files')

    await fireEvent.press(await screen.findByTestId(`file-open-${ultrasound.id}`))

    expect(await screen.findByText('No pudimos abrir el archivo')).toBeOnTheScreen()
    expect(
      screen.getByText('Este teléfono no tiene una app para abrir este tipo de archivo.'),
    ).toBeOnTheScreen()
  })

  it('opens one file at a time, and says which one is opening', async () => {
    let finish: (value: null) => void = () => undefined
    jest.mocked(viewDocument).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    await openFromProfile('profile-files')

    await fireEvent.press(await screen.findByTestId(`file-open-${labResult.id}`))

    expect(
      await screen.findByRole('button', { name: 'Abrir biometria.pdf, abriendo' }),
    ).toBeOnTheScreen()
    expect(screen.getByTestId(`file-open-${ultrasound.id}`)).toBeDisabled()
    finish(null)
    expect(await screen.findByRole('button', { name: 'Abrir biometria.pdf' })).toBeOnTheScreen()
  })

  it('says when there are none', async () => {
    server.use(
      http.get('*/patients/:id/attachments', () =>
        HttpResponse.json({ ...testAttachmentPage, attachments: [], total: 0 }),
      ),
    )
    await openFromProfile('profile-files')

    expect(await screen.findByText('Todavía no hay archivos.')).toBeOnTheScreen()
  })

  it('reads the older ones a page at a time', async () => {
    server.use(
      http.get('*/patients/:id/attachments', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'))
        return HttpResponse.json({
          ...testAttachmentPage,
          attachments:
            page === 1
              ? testAttachments
              : [{ ...labResult, id: 'older', originalName: 'receta.pdf', description: null }],
          page,
          total: 3,
        })
      }),
    )
    await openFromProfile('profile-files')

    await fireEvent.press(await screen.findByRole('button', { name: 'Más antiguos' }))

    expect(await screen.findByText('receta.pdf')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Más antiguos' })).not.toBeOnTheScreen()
  })

  it('says when they cannot be read, tries again, and reads them again when pulled down', async () => {
    server.use(http.get('*/patients/:id/attachments', () => HttpResponse.json({}, { status: 500 })))
    await openFromProfile('profile-files', 'en')

    expect(await screen.findByText("We couldn't load your files")).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('biometria.pdf')).toBeOnTheScreen()

    server.use(
      http.get('*/patients/:id/attachments', () =>
        HttpResponse.json({ ...testAttachmentPage, attachments: [ultrasound], total: 1 }),
      ),
    )
    await fireEvent(screen.getByTestId('my-files-screen'), 'refresh')
    await screen.findByText('ultrasonido-abdominal.png')
    expect(screen.queryByText('biometria.pdf')).not.toBeOnTheScreen()
  })
})
