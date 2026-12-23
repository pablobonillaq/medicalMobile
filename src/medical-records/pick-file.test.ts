import { pick } from '@react-native-documents/picker'
import { launchCamera } from 'react-native-image-picker'
import { pickDocument, takePhoto } from './pick-file'

const document = {
  uri: 'content://documents/1',
  name: 'receta.pdf',
  type: 'application/pdf',
  size: 2048,
  error: null,
  nativeType: 'application/pdf',
  isVirtual: false,
  convertibleToMimeTypes: null,
  hasRequestedType: true,
}

describe('pickDocument', () => {
  it('gives the PDF or image chosen in the system’s picker', async () => {
    jest.mocked(pick).mockResolvedValueOnce([document])

    await expect(pickDocument()).resolves.toEqual({
      file: {
        uri: 'content://documents/1',
        name: 'receta.pdf',
        type: 'application/pdf',
        size: 2048,
      },
    })
    expect(pick).toHaveBeenCalledWith({ type: ['application/pdf', 'image/*'], mode: 'import' })
  })

  it('fills in what the picker does not say, for the rules to check', async () => {
    jest.mocked(pick).mockResolvedValueOnce([{ ...document, name: null, type: null, size: null }])

    await expect(pickDocument()).resolves.toEqual({
      file: { uri: 'content://documents/1', name: 'archivo', type: '', size: 0 },
    })
  })

  it('gives nothing when the patient changes their mind, and says when the picker fails', async () => {
    jest
      .mocked(pick)
      .mockRejectedValueOnce(Object.assign(new Error(), { code: 'OPERATION_CANCELED' }))
    await expect(pickDocument()).resolves.toBeNull()

    jest.mocked(pick).mockRejectedValueOnce(new Error('Failed'))
    await expect(pickDocument()).resolves.toEqual({ error: 'unknown' })
  })
})

describe('takePhoto', () => {
  it('gives a JPEG of the photo, under the name it gets in the record', async () => {
    jest.mocked(launchCamera).mockResolvedValueOnce({
      assets: [{ uri: 'file:///cache/photo.jpg', type: 'image/jpeg', fileSize: 350_000 }],
    })

    await expect(takePhoto('foto-2026-12-23.jpg')).resolves.toEqual({
      file: {
        uri: 'file:///cache/photo.jpg',
        name: 'foto-2026-12-23.jpg',
        type: 'image/jpeg',
        size: 350_000,
      },
    })
    expect(launchCamera).toHaveBeenCalledWith({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 2048,
      maxHeight: 2048,
      saveToPhotos: false,
    })
  })

  it('takes the photo as a JPEG when the camera does not say its type or size', async () => {
    jest
      .mocked(launchCamera)
      .mockResolvedValueOnce({ assets: [{ uri: 'file:///cache/photo.jpg' }] })

    await expect(takePhoto('foto.jpg')).resolves.toMatchObject({
      file: { type: 'image/jpeg', size: 0 },
    })
  })

  it('gives nothing when the patient closes the camera, and says why there is no photo', async () => {
    jest.mocked(launchCamera).mockResolvedValueOnce({ didCancel: true })
    await expect(takePhoto('foto.jpg')).resolves.toBeNull()

    jest.mocked(launchCamera).mockResolvedValueOnce({ errorCode: 'camera_unavailable' })
    await expect(takePhoto('foto.jpg')).resolves.toEqual({ error: 'cameraUnavailable' })

    jest.mocked(launchCamera).mockResolvedValueOnce({ errorCode: 'permission' })
    await expect(takePhoto('foto.jpg')).resolves.toEqual({ error: 'permission' })

    jest.mocked(launchCamera).mockResolvedValueOnce({ errorCode: 'others' })
    await expect(takePhoto('foto.jpg')).resolves.toEqual({ error: 'unknown' })

    jest.mocked(launchCamera).mockResolvedValueOnce({ assets: [] })
    await expect(takePhoto('foto.jpg')).resolves.toEqual({ error: 'unknown' })
  })
})
