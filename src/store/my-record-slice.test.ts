import { testAttachmentPage, testAttachments, testMedicalHistory } from '@mocks/medical-records'
import { server } from '@mocks/node'
import { testProfile } from '@mocks/patients'
import { http, HttpResponse } from 'msw'
import {
  fetchMyFiles,
  fetchMyMedicalHistory,
  MY_FILES_PAGE_SIZE,
  selectMyFiles,
  selectMyMedicalHistory,
} from './my-record-slice'
import { fetchProfile } from './profile-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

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

  it('forgets the record when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchMyMedicalHistory())
    await store.dispatch(fetchMyFiles(1))

    store.dispatch(sessionExpired())

    expect(selectMyMedicalHistory(store.getState())).toEqual({ item: null, status: 'idle' })
    expect(selectMyFiles(store.getState())).toMatchObject({ items: [], status: 'idle' })
  })
})
