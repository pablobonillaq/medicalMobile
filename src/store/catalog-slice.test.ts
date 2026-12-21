import { doctors, services } from '@mocks/catalog'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import { fetchDoctors, fetchServices, selectDoctors, selectServices } from './catalog-slice'
import { makeStore } from './store'

describe('catalog slice', () => {
  it('reads the services, keeping only what the screens show', async () => {
    const store = makeStore()

    const pending = store.dispatch(fetchServices())
    expect(selectServices(store.getState()).status).toBe('loading')
    await pending

    const { items, status } = selectServices(store.getState())
    expect(status).toBe('loaded')
    expect(items).toHaveLength(services.length)
    expect(items[0]).toEqual({
      id: services[0].id,
      name: 'Consulta general',
      description: 'Valoración médica de primera vez o de seguimiento.',
      durationMinutes: 30,
    })
  })

  it('reads the doctors', async () => {
    const store = makeStore()

    await store.dispatch(fetchDoctors())

    expect(selectDoctors(store.getState())).toEqual({ items: doctors, status: 'loaded' })
  })

  it('asks once while an answer is on its way', async () => {
    let requests = 0
    server.use(
      http.get('*/services', () => {
        requests += 1
        return HttpResponse.json({ services })
      }),
    )
    const store = makeStore()

    await Promise.all([store.dispatch(fetchServices()), store.dispatch(fetchServices())])

    expect(requests).toBe(1)
  })

  it('keeps what it had when the API fails or answers something unexpected', async () => {
    const store = makeStore()
    await store.dispatch(fetchDoctors())
    server.use(http.get('*/doctors', () => HttpResponse.json({ doctors: [{ id: 1 }] })))

    await store.dispatch(fetchDoctors())

    expect(selectDoctors(store.getState())).toEqual({ items: doctors, status: 'failed' })
  })

  it('says when the services could not be read', async () => {
    server.use(http.get('*/services', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(fetchServices())

    expect(selectServices(store.getState())).toEqual({ items: [], status: 'failed' })
  })
})
