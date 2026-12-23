import { readForm } from '@mocks/handlers'
import { server } from '@mocks/node'
import { pick, type DocumentPickerResponse } from '@react-native-documents/picker'
import { fireEvent, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { launchCamera } from 'react-native-image-picker'
import { clinicDate } from '@/config/clinic'
import { renderWithProviders } from '@/test/render'
import { FileUploadForm } from './file-upload-form'

// What the system's picker gives for a document the patient chose
const picked = (name: string, type: string, size: number): [DocumentPickerResponse] => [
  {
    uri: `content://documents/${name}`,
    name,
    type,
    size,
    error: null,
    nativeType: type,
    isVirtual: false,
    convertibleToMimeTypes: null,
    hasRequestedType: true,
  },
]

const choose = () => fireEvent.press(screen.getByTestId('upload-choose'))
const submit = () => fireEvent.press(screen.getByTestId('upload-submit'))

describe('FileUploadForm', () => {
  it('uploads the chosen document with its type and description, and starts over', async () => {
    let sent: Awaited<ReturnType<typeof readForm>> | undefined
    server.use(
      http.post('*/patients/:id/attachments', async ({ request }) => {
        sent = await readForm(request)
      }),
    )
    jest.mocked(pick).mockResolvedValueOnce(picked('receta.pdf', 'application/pdf', 2048))
    await renderWithProviders(<FileUploadForm />)

    expect(screen.getByText('Todavía no eliges un archivo.')).toBeOnTheScreen()
    await choose()
    expect(screen.getByText('Elegido: receta.pdf, 2 kB')).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: 'Otro' })).toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'Receta' }))
    await fireEvent.changeText(screen.getByLabelText('Descripción (opcional)'), ' Antibiótico ')
    await submit()

    expect(await screen.findByText('Subimos el archivo.')).toBeOnTheScreen()
    expect(sent?.get('category')).toBe('prescription')
    expect(sent?.get('description')).toBe('Antibiótico')
    expect(screen.getByText('Todavía no eliges un archivo.')).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: 'Otro' })).toBeChecked()
    expect(screen.getByLabelText('Descripción (opcional)')).toHaveDisplayValue('')
  })

  it('asks for a file before uploading', async () => {
    await renderWithProviders(<FileUploadForm />)

    await submit()

    expect(screen.getByText('Elige un archivo.')).toBeOnTheScreen()
  })

  it('explains a wrong file as soon as it is chosen, and does not upload it', async () => {
    const posted = jest.fn()
    server.use(http.post('*/patients/:id/attachments', posted))
    jest
      .mocked(pick)
      .mockResolvedValueOnce(picked('notas.docx', 'application/msword', 2048))
      .mockResolvedValueOnce(picked('estudio.pdf', 'application/pdf', 11 * 1024 * 1024))
    await renderWithProviders(<FileUploadForm />)

    await choose()
    expect(screen.getByText('Elige un PDF, JPG, PNG o WebP.')).toBeOnTheScreen()
    await choose()
    expect(screen.getByText('El archivo pesa más de 10 MB.')).toBeOnTheScreen()
    await submit()

    expect(posted).not.toHaveBeenCalled()
  })

  it('keeps the chosen file when the patient closes the picker', async () => {
    jest
      .mocked(pick)
      .mockResolvedValueOnce(picked('receta.pdf', 'application/pdf', 2048))
      .mockRejectedValueOnce(Object.assign(new Error(), { code: 'OPERATION_CANCELED' }))
    await renderWithProviders(<FileUploadForm />)

    await choose()
    await choose()

    expect(screen.getByText('Elegido: receta.pdf, 2 kB')).toBeOnTheScreen()
  })

  it('takes a photo, named by the day it was taken', async () => {
    jest.mocked(launchCamera).mockResolvedValueOnce({
      assets: [{ uri: 'file:///cache/photo.jpg', type: 'image/jpeg', fileSize: 350_000 }],
    })
    await renderWithProviders(<FileUploadForm />)

    await fireEvent.press(screen.getByTestId('upload-photo'))

    expect(
      screen.getByText(`Elegido: foto-${clinicDate(new Date())}.jpg, 342 kB`),
    ).toBeOnTheScreen()
  })

  it('says why no file came from the camera or the picker', async () => {
    jest.mocked(launchCamera).mockResolvedValueOnce({ errorCode: 'permission' })
    jest.mocked(pick).mockRejectedValueOnce(new Error('Failed'))
    await renderWithProviders(<FileUploadForm />)

    await fireEvent.press(screen.getByTestId('upload-photo'))
    expect(
      screen.getByText(
        'La app no tiene permiso para usar la cámara. Puedes darlo en los ajustes del teléfono.',
      ),
    ).toBeOnTheScreen()

    await choose()
    expect(screen.getByText('No pudimos abrir el selector. Inténtalo de nuevo.')).toBeOnTheScreen()
  })

  it('explains why the API did not take the file, and keeps it chosen', async () => {
    server.use(
      http.post('*/patients/:id/attachments', () => HttpResponse.json({}, { status: 415 })),
    )
    jest.mocked(pick).mockResolvedValueOnce(picked('receta.pdf', 'application/pdf', 2048))
    await renderWithProviders(<FileUploadForm />)

    await choose()
    await submit()

    expect(await screen.findByText('No pudimos subir el archivo')).toBeOnTheScreen()
    expect(
      screen.getByText('El contenido del archivo no es un PDF, JPG, PNG o WebP.'),
    ).toBeOnTheScreen()
    expect(screen.getByText('Elegido: receta.pdf, 2 kB')).toBeOnTheScreen()
  })
})
