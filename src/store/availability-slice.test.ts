import { testAvailability } from '@mocks/appointments'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import { fetchAvailability, selectAvailability } from './availability-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

const query = {
  doctorId: '0190a7b2-2222-7000-8000-000000000003',
  serviceId: '0190a7b2-1111-7000-8000-000000000004',
  date: '2030-11-26',
}

describe('fetchAvailability', () => {
  it('reads the free times of the doctor for the service on the date', async () => {
    let url: URL | undefined
    server.use(
      http.get('*/availability', ({ request }) => {
        url = new URL(request.url)
        return HttpResponse.json(testAvailability)
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(fetchAvailability(query))
    expect(selectAvailability(store.getState())).toMatchObject({ query, status: 'loading' })
    await pending

    expect(Object.fromEntries(url!.searchParams)).toEqual(query)
    expect(selectAvailability(store.getState())).toMatchObject({
      query,
      slots: testAvailability.slots,
      status: 'loaded',
    })
  })

  it.each([400, 404])('says the date is not valid when the API answers %i', async (status) => {
    server.use(http.get('*/availability', () => HttpResponse.json({}, { status })))
    const store = makeStore()

    await store.dispatch(fetchAvailability(query))

    expect(selectAvailability(store.getState()).status).toBe('invalidDate')
  })

  it('fails when the API fails', async () => {
    server.use(http.get('*/availability', () => HttpResponse.json({}, { status: 500 })))
    const store = makeStore()

    await store.dispatch(fetchAvailability(query))

    expect(selectAvailability(store.getState()).status).toBe('failed')
  })

  it('keeps only the answer to the last question', async () => {
    const store = makeStore()
    const later = { ...query, date: '2030-11-27' }

    const first = store.dispatch(fetchAvailability(query))
    const second = store.dispatch(fetchAvailability(later))
    store.dispatch(fetchAvailability.fulfilled(testAvailability, first.requestId, query))
    store.dispatch(fetchAvailability.rejected(null, first.requestId, query))
    await second

    expect(selectAvailability(store.getState())).toMatchObject({ query: later, status: 'loaded' })
  })

  it('forgets the times when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchAvailability(query))

    store.dispatch(sessionExpired())

    expect(selectAvailability(store.getState())).toMatchObject({ query: null, status: 'idle' })
  })
})
