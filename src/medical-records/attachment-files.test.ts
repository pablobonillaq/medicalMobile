import { testAttachments } from '@mocks/medical-records'
import { server } from '@mocks/node'
import { viewDocument } from '@react-native-documents/viewer'
import { http, HttpResponse } from 'msw'
import { FileSystem } from 'react-native-file-access'
import { attachmentPath, clearAttachmentFiles, openAttachment } from './attachment-files'

const [labResult, ultrasound] = testAttachments
const view = jest.mocked(viewDocument)

describe('openAttachment', () => {
  it('saves the file in the app’s cache, named by its id, and opens it in the phone’s viewer', async () => {
    let path: string | undefined
    server.use(
      http.get('*/patients/:id/attachments/:attachmentId/download', ({ request }) => {
        path = new URL(request.url).pathname
        return HttpResponse.text('%PDF')
      }),
    )

    await expect(openAttachment(labResult)).resolves.toBeNull()

    expect(path).toBe(`/patients/${labResult.patientId}/attachments/${labResult.id}/download`)
    expect(attachmentPath(labResult)).toBe(`/cache/attachment-${labResult.id}.pdf`)
    await expect(FileSystem.exists(attachmentPath(labResult))).resolves.toBe(true)
    expect(view).toHaveBeenCalledWith({
      uri: `file:///cache/attachment-${labResult.id}.pdf`,
      mimeType: 'application/pdf',
      headerTitle: 'biometria.pdf',
      grantPermissions: 'read',
    })
  })

  it('names each type of file by its extension', () => {
    expect(attachmentPath(ultrasound)).toMatch(/\.png$/)
    expect(attachmentPath({ id: '1', mimeType: 'image/jpeg' })).toMatch(/\.jpg$/)
    expect(attachmentPath({ id: '1', mimeType: 'image/webp' })).toMatch(/\.webp$/)
    expect(attachmentPath({ id: '1', mimeType: 'text/plain' })).toMatch(/\.bin$/)
  })

  it('says why the file did not open', async () => {
    server.use(
      http.get('*/patients/:id/attachments/:attachmentId/download', () => HttpResponse.error()),
    )
    await expect(openAttachment(labResult)).resolves.toBe('network')

    server.use(
      http.get('*/patients/:id/attachments/:attachmentId/download', () =>
        HttpResponse.json({}, { status: 404 }),
      ),
    )
    await expect(openAttachment(labResult)).resolves.toBe('unknown')
    expect(view).not.toHaveBeenCalled()

    server.resetHandlers()
    view.mockRejectedValueOnce(
      Object.assign(new Error('No app'), { code: 'UNABLE_TO_OPEN_FILE_TYPE' }),
    )
    await expect(openAttachment(labResult)).resolves.toBe('noApp')

    view.mockRejectedValueOnce(new Error('Closed'))
    await expect(openAttachment(labResult)).resolves.toBe('unknown')
  })
})

describe('clearAttachmentFiles', () => {
  it('deletes the files saved to open them, and nothing else', async () => {
    await openAttachment(labResult)
    await openAttachment(ultrasound)
    await FileSystem.fetch('http://localhost:3000/health', { path: '/cache/other' })

    await clearAttachmentFiles()

    await expect(FileSystem.exists(attachmentPath(labResult))).resolves.toBe(false)
    await expect(FileSystem.exists(attachmentPath(ultrasound))).resolves.toBe(false)
    await expect(FileSystem.exists('/cache/other')).resolves.toBe(true)
  })
})
