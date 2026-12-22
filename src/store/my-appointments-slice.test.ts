import { pastAppointment, upcomingAppointment } from '@mocks/appointments'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import { cancelAppointment, confirmAppointment } from './appointment-changes-slice'
import { bookAppointment } from './booking-slice'
import {
  fetchAppointment,
  fetchPast,
  fetchUpcoming,
  PAST_PAGE_SIZE,
  selectCurrentAppointment,
  selectPast,
  selectUpcoming,
} from './my-appointments-slice'
import { signOut } from './session-slice'
import { rescheduleAppointment } from './reschedule-slice'
import { makeStore } from './store'

describe('my appointments slice', () => {
  it('reads the upcoming ones from now on, the nearest first', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get('*/appointments', ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({
          appointments: [upcomingAppointment],
          page: 1,
          pageSize: 100,
          total: 1,
        })
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(fetchUpcoming())
    expect(selectUpcoming(store.getState()).status).toBe('loading')
    await pending

    expect(selectUpcoming(store.getState())).toEqual({
      items: [upcomingAppointment],
      status: 'loaded',
    })
    expect(Object.fromEntries(query ?? [])).toMatchObject({
      order: 'asc',
      page: '1',
      pageSize: '100',
    })
    expect(Date.parse(query?.get('from') ?? '')).not.toBeNaN()
  })

  it('reads the past ones a page at a time, adding each page to the list', async () => {
    const pages: string[] = []
    server.use(
      http.get('*/appointments', ({ request }) => {
        const query = new URL(request.url).searchParams
        pages.push(`${query.get('page')} ${query.get('order')} ${query.get('to') ? 'to' : ''}`)
        const page = Number(query.get('page'))
        return HttpResponse.json({
          appointments: [{ ...pastAppointment, id: `past-${page}` }],
          page,
          pageSize: PAST_PAGE_SIZE,
          total: 12,
        })
      }),
    )
    const store = makeStore()

    await store.dispatch(fetchPast(1))
    await store.dispatch(fetchPast(2))

    expect(pages).toEqual(['1 desc to', '2 desc to'])
    expect(selectPast(store.getState())).toMatchObject({
      page: 2,
      total: 12,
      status: 'loaded',
    })
    expect(selectPast(store.getState()).items.map(({ id }) => id)).toEqual(['past-1', 'past-2'])

    // Page 1 starts the list again
    await store.dispatch(fetchPast(1))
    expect(selectPast(store.getState()).items).toHaveLength(1)
  })

  it('says when a list could not be read', async () => {
    server.use(http.get('*/appointments', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(fetchUpcoming())
    await store.dispatch(fetchPast(1))

    expect(selectUpcoming(store.getState()).status).toBe('failed')
    expect(selectPast(store.getState()).status).toBe('failed')
  })

  describe('one appointment', () => {
    it('shows what the list has while the API answers, then the answer', async () => {
      const store = makeStore()
      await store.dispatch(fetchUpcoming())
      server.use(
        http.get('*/appointments/:id', () =>
          HttpResponse.json({ appointment: { ...upcomingAppointment, notes: 'Llegar en ayunas' } }),
        ),
      )

      const pending = store.dispatch(fetchAppointment(upcomingAppointment.id))
      expect(selectCurrentAppointment(store.getState())).toEqual({
        item: upcomingAppointment,
        status: 'loading',
      })
      await pending

      expect(selectCurrentAppointment(store.getState())).toMatchObject({
        item: { notes: 'Llegar en ayunas' },
        status: 'loaded',
      })
      // The list shows the latest answer too
      expect(selectUpcoming(store.getState()).items[0].notes).toBe('Llegar en ayunas')
    })

    it('keeps showing it while it is read again', async () => {
      const store = makeStore()
      await store.dispatch(fetchAppointment(upcomingAppointment.id))

      const pending = store.dispatch(fetchAppointment(upcomingAppointment.id))
      expect(selectCurrentAppointment(store.getState()).item).toEqual(upcomingAppointment)
      await pending
    })

    it('says when it does not exist, or is not the patient’s', async () => {
      const store = makeStore()
      await store.dispatch(fetchAppointment(upcomingAppointment.id))

      await store.dispatch(fetchAppointment('someone-elses'))

      expect(selectCurrentAppointment(store.getState())).toEqual({
        item: null,
        status: 'notFound',
      })
    })

    it('keeps it when the API cannot be reached', async () => {
      const store = makeStore()
      await store.dispatch(fetchAppointment(upcomingAppointment.id))
      server.use(http.get('*/appointments/:id', () => HttpResponse.error()))

      await store.dispatch(fetchAppointment(upcomingAppointment.id))

      expect(selectCurrentAppointment(store.getState())).toEqual({
        item: upcomingAppointment,
        status: 'failed',
      })
    })
  })

  it('shows a change wherever the appointment is', async () => {
    const store = makeStore()
    await store.dispatch(fetchUpcoming())
    await store.dispatch(fetchPast(1))
    await store.dispatch(fetchAppointment(upcomingAppointment.id))

    await store.dispatch(confirmAppointment(upcomingAppointment.id))
    expect(selectUpcoming(store.getState()).items[0].status).toBe('confirmed')
    expect(selectCurrentAppointment(store.getState()).item?.status).toBe('confirmed')

    await store.dispatch(cancelAppointment({ id: pastAppointment.id }))
    expect(selectPast(store.getState()).items[0].status).toBe('cancelled')
    expect(selectCurrentAppointment(store.getState()).item?.status).toBe('confirmed')
  })

  it('adds a new appointment among the upcoming ones by date, and moves one to its new time', async () => {
    const store = makeStore()
    await store.dispatch(fetchUpcoming())
    const sooner = '2030-11-20T15:00:00.000Z'

    const booked = await store.dispatch(
      bookAppointment({
        doctorId: upcomingAppointment.doctor.id,
        serviceId: upcomingAppointment.service.id,
        startsAt: sooner,
      }),
    )
    const newId = (booked.payload as { id: string }).id
    expect(selectUpcoming(store.getState()).items.map(({ id }) => id)).toEqual([
      newId,
      upcomingAppointment.id,
    ])
    expect(selectCurrentAppointment(store.getState())).toMatchObject({
      item: { id: newId },
      status: 'loaded',
    })

    await store.dispatch(
      rescheduleAppointment({ id: upcomingAppointment.id, startsAt: '2030-11-19T15:00:00.000Z' }),
    )
    expect(selectUpcoming(store.getState()).items.map(({ id }) => id)).toEqual([
      upcomingAppointment.id,
      newId,
    ])
    expect(selectCurrentAppointment(store.getState()).item?.startsAt).toBe(
      '2030-11-19T15:00:00.000Z',
    )
  })

  it('forgets everything when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchUpcoming())
    await store.dispatch(fetchAppointment(upcomingAppointment.id))

    await store.dispatch(signOut())

    expect(selectUpcoming(store.getState())).toEqual({ items: [], status: 'idle' })
    expect(selectCurrentAppointment(store.getState()).item).toBeNull()
  })
})
