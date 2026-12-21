// Adapted from medical-web (src/store/appointment-changes-slice.test.ts): the app calls the API
// without /api, and the slice is cleared when the session ends
import { upcomingAppointment } from '@mocks/appointments'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import {
  cancelAppointment,
  changeErrorCleared,
  changeErrorFor,
  confirmAppointment,
  selectChangeError,
  selectChanging,
} from './appointment-changes-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

const { id } = upcomingAppointment

describe('confirmAppointment', () => {
  it('confirms the appointment', async () => {
    let sent: { url: string; body: unknown } | undefined
    server.use(
      http.patch('*/appointments/:id/status', async ({ request }) => {
        sent = { url: new URL(request.url).pathname, body: await request.json() }
        return HttpResponse.json({ appointment: { ...upcomingAppointment, status: 'confirmed' } })
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(confirmAppointment(id))
    expect(selectChanging(store.getState())).toBe(true)
    const result = await pending

    expect(sent).toEqual({ url: `/appointments/${id}/status`, body: { status: 'confirmed' } })
    expect(result.payload).toMatchObject({ status: 'confirmed' })
    expect(selectChanging(store.getState())).toBe(false)
  })

  it.each([
    [400, 'notAllowed'],
    [409, 'alreadyChanged'],
    [500, 'unknown'],
  ] as const)('explains an answer %i as %s', async (status, reason) => {
    server.use(http.patch('*/appointments/:id/status', () => HttpResponse.json({}, { status })))
    const store = makeStore()

    await store.dispatch(confirmAppointment(id))

    expect(selectChangeError(store.getState())).toBe(reason)
    expect(selectChanging(store.getState())).toBe(false)
  })
})

describe('cancelAppointment', () => {
  it('cancels with the reason, or without one', async () => {
    const bodies: unknown[] = []
    server.use(
      http.patch('*/appointments/:id/cancel', async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ appointment: { ...upcomingAppointment, status: 'cancelled' } })
      }),
    )
    const store = makeStore()

    await store.dispatch(cancelAppointment({ id, reason: 'Tengo otro compromiso' }))
    await store.dispatch(cancelAppointment({ id }))

    expect(bodies).toEqual([{ reason: 'Tengo otro compromiso' }, {}])
  })

  it('explains that the service could not be reached', async () => {
    server.use(http.patch('*/appointments/:id/cancel', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(cancelAppointment({ id }))

    expect(selectChangeError(store.getState())).toBe('network')
  })
})

describe('the change error', () => {
  it('is cleared for a new attempt, and when the session ends', async () => {
    server.use(
      http.patch('*/appointments/:id/status', () => HttpResponse.json({}, { status: 409 })),
    )
    const store = makeStore()
    await store.dispatch(confirmAppointment(id))

    store.dispatch(changeErrorCleared())
    expect(selectChangeError(store.getState())).toBeNull()

    await store.dispatch(confirmAppointment(id))
    store.dispatch(sessionExpired())
    expect(selectChangeError(store.getState())).toBeNull()
  })

  it('is "unknown" for anything else', () => {
    expect(changeErrorFor(new Error('Boom'))).toBe('unknown')
    const store = makeStore()
    store.dispatch(confirmAppointment.rejected(null, 'request-1', id))
    expect(selectChangeError(store.getState())).toBe('unknown')
  })
})
