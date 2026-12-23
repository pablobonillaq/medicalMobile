import { testAttachmentPage, testAttachments, testMedicalHistory } from '@mocks/medical-records'
import { readForm } from '@mocks/handlers'
import { server } from '@mocks/node'
import { testProfile } from '@mocks/patients'
import { http, HttpResponse } from 'msw'
import {
  fetchMyFiles,
  fetchMyMedicalHistory,
  MY_FILES_PAGE_SIZE,
  selectMyFiles,
  selectMyMedicalHistory,
  selectUpload,
  uploadErrorCleared,
  uploadMyFile,
} from './my-record-slice'
import { fetchProfile } from './profile-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

// A PDF the patient picked on the phone
const file = {
  uri: 'content://documents/1',
  name: 'receta.pdf',
  type: 'application/pdf',
  size: 2048,
}

describe('my record slice', () => {
  it('reads the medical history under the patient’s id, reading the profile for it once', async () => {
    const paths: string[] = []
    server.use(
      http.get('*/patients/*', ({ request }) => {
        paths.push(new URL(request.url).pathname)
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(fetchMyMedicalHistory())
    expect(selectMyMedicalHistory(store.getState()).status).toBe('loading')
    await pending
    await store.dispatch(fetchMyMedicalHistory())

    expect(selectMyMedicalHistory(store.getState())).toEqual({
      item: testMedicalHistory,
      status: 'loaded',
    })
    expect(paths).toEqual([
      '/patients/me',
      `/patients/${testProfile.id}/medical-history`,
      `/patients/${testProfile.id}/medical-history`,
    ])
  })

  it('keeps that nothing was recorded yet', async () => {
    server.use(
      http.get('*/patients/:id/medical-history', () => HttpResponse.json({ medicalHistory: null })),
    )
    const store = makeStore()

    await store.dispatch(fetchMyMedicalHistory())

    expect(selectMyMedicalHistory(store.getState())).toEqual({ item: null, status: 'loaded' })
  })

  it('says when the medical history cannot be read, also when the profile cannot', async () => {
    server.use(http.get('*/patients/me', () => HttpResponse.json({}, { status: 500 })))
    const store = makeStore()

    await store.dispatch(fetchMyMedicalHistory())
    expect(selectMyMedicalHistory(store.getState()).status).toBe('failed')

    server.resetHandlers()
    server.use(
      http.get('*/patients/:id/medical-history', () => HttpResponse.json({}, { status: 500 })),
    )
    await store.dispatch(fetchProfile())
    await store.dispatch(fetchMyMedicalHistory())
    expect(selectMyMedicalHistory(store.getState()).status).toBe('failed')
  })

  it('reads the files a page at a time, adding each page to the list', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get('*/patients/:id/attachments', ({ request }) => {
        query = new URL(request.url).searchParams
        const page = Number(query.get('page'))
        return HttpResponse.json({
          ...testAttachmentPage,
          attachments: page === 1 ? testAttachments : [{ ...testAttachments[0], id: 'older' }],
          page,
          total: 3,
        })
      }),
    )
    const store = makeStore()

    await store.dispatch(fetchMyFiles(1))
    expect(Object.fromEntries(query!)).toEqual({ page: '1', pageSize: String(MY_FILES_PAGE_SIZE) })
    await store.dispatch(fetchMyFiles(2))

    expect(selectMyFiles(store.getState())).toMatchObject({ status: 'loaded', page: 2, total: 3 })
    expect(selectMyFiles(store.getState()).items).toHaveLength(3)

    await store.dispatch(fetchMyFiles(1))
    expect(selectMyFiles(store.getState()).items).toHaveLength(2)
  })

  it('says when the files cannot be read, and keeps what it had', async () => {
    const store = makeStore()
    await store.dispatch(fetchMyFiles(1))
    server.use(http.get('*/patients/:id/attachments', () => HttpResponse.json({}, { status: 500 })))

    const pending = store.dispatch(fetchMyFiles(2))
    expect(selectMyFiles(store.getState()).status).toBe('loading')
    await pending

    expect(selectMyFiles(store.getState())).toMatchObject({ status: 'failed', page: 1 })
    expect(selectMyFiles(store.getState()).items).toHaveLength(2)
  })

  it('uploads a file as a form, and puts it first in the list', async () => {
    let sent: Awaited<ReturnType<typeof readForm>> | undefined
    let path: string | undefined
    server.use(
      http.post('*/patients/:id/attachments', async ({ request }) => {
        path = new URL(request.url).pathname
        sent = await readForm(request)
      }),
    )
    const store = makeStore()
    await store.dispatch(fetchMyFiles(1))

    const pending = store.dispatch(
      uploadMyFile({ file, category: 'prescription', description: 'Receta' }),
    )
    expect(selectUpload(store.getState())).toEqual({ uploading: true, error: null })
    await pending

    expect(path).toBe(`/patients/${testProfile.id}/attachments`)
    expect(sent?.get('category')).toBe('prescription')
    expect(sent?.get('description')).toBe('Receta')
    expect(sent?.has('file')).toBe(true)
    expect(selectUpload(store.getState())).toEqual({ uploading: false, error: null })
    expect(selectMyFiles(store.getState()).items[0]).toMatchObject({ category: 'prescription' })
    expect(selectMyFiles(store.getState()).total).toBe(3)
  })

  it('sends no description when there is none', async () => {
    let sent: Awaited<ReturnType<typeof readForm>> | undefined
    server.use(
      http.post('*/patients/:id/attachments', async ({ request }) => {
        sent = await readForm(request)
      }),
    )
    const store = makeStore()

    await store.dispatch(uploadMyFile({ file, category: 'other' }))

    expect(sent?.has('description')).toBe(false)
  })

  it.each([
    [400, 'invalidData'],
    [403, 'notAllowed'],
    [404, 'notAllowed'],
    [413, 'tooLarge'],
    [415, 'wrongType'],
    [500, 'unknown'],
  ] as const)('explains an answer %i to an upload as %s', async (status, reason) => {
    server.use(http.post('*/patients/:id/attachments', () => HttpResponse.json({}, { status })))
    const store = makeStore()

    await store.dispatch(uploadMyFile({ file, category: 'other' }))

    expect(selectUpload(store.getState())).toEqual({ uploading: false, error: reason })
  })

  it('says when an upload could not reach the API, and forgets it on request', async () => {
    server.use(http.post('*/patients/:id/attachments', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(uploadMyFile({ file, category: 'other' }))
    expect(selectUpload(store.getState()).error).toBe('network')

    store.dispatch(uploadErrorCleared())
    expect(selectUpload(store.getState()).error).toBeNull()
  })

  it('counts an upload that ended without an answer as unknown', () => {
    const store = makeStore()

    store.dispatch(
      uploadMyFile.rejected(new Error('Aborted'), 'request-1', { file, category: 'other' }),
    )

    expect(selectUpload(store.getState()).error).toBe('unknown')
  })

  it('forgets the record when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchMyMedicalHistory())
    await store.dispatch(fetchMyFiles(1))

    store.dispatch(sessionExpired())

    expect(selectMyMedicalHistory(store.getState())).toEqual({ item: null, status: 'idle' })
    expect(selectMyFiles(store.getState())).toMatchObject({ items: [], status: 'idle' })
  })
})
