// Copied from medical-web (src/store/booking-slice.test.ts), with Jest instead of Vitest
import { upcomingAppointment } from '@mocks/appointments'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import {
  bookAppointment,
  bookErrorCleared,
  selectBookError,
  selectBooking,
  type BookingValues,
} from './booking-slice'
import { makeStore } from './store'

const values: BookingValues = {
  doctorId: upcomingAppointment.doctor.id,
  serviceId: upcomingAppointment.service.id,
  startsAt: upcomingAppointment.startsAt,
  notes: 'Dolor abdominal',
}

describe('bookAppointment', () => {
  it('books the time and returns the new appointment', async () => {
    let sent: unknown
    server.use(
      http.post('*/appointments', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ appointment: upcomingAppointment }, { status: 201 })
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(bookAppointment(values))
    expect(selectBooking(store.getState())).toBe(true)
    const result = await pending

    expect(sent).toEqual(values)
    expect(result.payload).toEqual(upcomingAppointment)
    expect(selectBooking(store.getState())).toBe(false)
    expect(selectBookError(store.getState())).toBeNull()
  })

  it.each([
    [409, 'slotTaken'],
    [400, 'invalidData'],
    [500, 'unknown'],
  ] as const)('explains an answer %i as %s', async (status, reason) => {
    server.use(http.post('*/appointments', () => HttpResponse.json({}, { status })))
    const store = makeStore()

    await store.dispatch(bookAppointment(values))

    expect(selectBookError(store.getState())).toBe(reason)
    expect(selectBooking(store.getState())).toBe(false)
  })

  it('says so when the API cannot be reached, and forgets it on request', async () => {
    server.use(http.post('*/appointments', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(bookAppointment(values))
    expect(selectBookError(store.getState())).toBe('network')

    store.dispatch(bookErrorCleared())
    expect(selectBookError(store.getState())).toBeNull()
  })

  it('counts a booking that ended without an answer as unknown', () => {
    const store = makeStore()

    store.dispatch(bookAppointment.rejected(new Error('Aborted'), 'request-id', values))

    expect(selectBookError(store.getState())).toBe('unknown')
  })
})
