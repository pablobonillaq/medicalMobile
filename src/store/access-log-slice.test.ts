import { server } from '@mocks/node'
import { testAccessLog } from '@mocks/patients'
import { http, HttpResponse } from 'msw'
import { ACCESS_LOG_PAGE_SIZE, fetchAccessLog, selectAccessLog } from './access-log-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

describe('fetchAccessLog', () => {
  it('reads who opened the record a page at a time, adding each page to the list', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get('*/patients/me/access-log', ({ request }) => {
        query = new URL(request.url).searchParams
        const page = Number(query.get('page'))
        return HttpResponse.json({
          ...testAccessLog,
          entries: page === 1 ? testAccessLog.entries : [{ ...testAccessLog.entries[0], id: 'e3' }],
          page,
          total: 3,
        })
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(fetchAccessLog(1))
    expect(selectAccessLog(store.getState()).status).toBe('loading')
    await pending
    expect(Object.fromEntries(query!)).toEqual({
      page: '1',
      pageSize: String(ACCESS_LOG_PAGE_SIZE),
    })

    await store.dispatch(fetchAccessLog(2))
    expect(selectAccessLog(store.getState())).toMatchObject({ status: 'loaded', page: 2, total: 3 })
    expect(selectAccessLog(store.getState()).entries).toHaveLength(3)

    await store.dispatch(fetchAccessLog(1))
    expect(selectAccessLog(store.getState()).entries).toHaveLength(2)
  })

  it('says when the API cannot give it, and keeps what it had', async () => {
    const store = makeStore()
    await store.dispatch(fetchAccessLog(1))
    server.use(http.get('*/patients/me/access-log', () => HttpResponse.json({}, { status: 500 })))

    await store.dispatch(fetchAccessLog(2))

    expect(selectAccessLog(store.getState())).toMatchObject({ status: 'failed', page: 1 })
    expect(selectAccessLog(store.getState()).entries).toHaveLength(2)
  })

  it('forgets it when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchAccessLog(1))

    store.dispatch(sessionExpired())

    expect(selectAccessLog(store.getState())).toMatchObject({ entries: [], status: 'idle' })
  })
})
