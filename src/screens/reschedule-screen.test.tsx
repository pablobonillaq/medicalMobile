import { upcomingAppointment } from '@mocks/appointments'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { appointmentDate } from '@/appointments/format'
import type { Appointment } from '@/appointments/types'
import { addDays, clinicDate } from '@/config/clinic'
import { AppointmentsNavigator } from '@/navigation/appointments-navigator'
import { fetchAppointment } from '@/store/my-appointments-slice'
import { sessionExpired } from '@/store/session-slice'
import { renderWithProviders } from '@/test/render'

// The fake API offers 9:00, 9:45 and 10:30 at the clinic every day (mocks/appointments.ts)
const today = clinicDate(new Date())

// The API answers with this appointment, in the list and alone
const answerWith = (appointment: Appointment) =>
  server.use(
    http.get('*/appointments', ({ request }) => {
      const upcoming = new URL(request.url).searchParams.has('from')
      return HttpResponse.json({
        appointments: upcoming ? [appointment] : [],
        page: 1,
        pageSize: 100,
        total: upcoming ? 1 : 0,
      })
    }),
    http.get('*/appointments/:id', () => HttpResponse.json({ appointment })),
  )

// From the list, to the appointment, to its new date and time
const openReschedule = async (locale: 'es' | 'en' = 'es') => {
  const view = await renderWithProviders(
    <NavigationContainer>
      <AppointmentsNavigator />
    </NavigationContainer>,
    { locale },
  )
  await fireEvent.press(await screen.findByRole('button', { name: /Ultrasonido/ }))
  await fireEvent.press(await screen.findByTestId('appointment-reschedule'))
  return view
}

describe('RescheduleScreen', () => {
  it('moves the appointment to another day and time, with the same doctor and service', async () => {
    let sent: unknown
    server.use(
      http.patch('*/appointments/:id/reschedule', async ({ request }) => {
        sent = await request.json()
        const startsAt = `${today}T16:30:00.000Z`
        return HttpResponse.json({ appointment: { ...upcomingAppointment, startsAt } })
      }),
    )
    await openReschedule()

    expect(screen.getByText('Tu cita ahora')).toBeOnTheScreen()
    expect(screen.getByText('martes, 26 de noviembre de 2030, 9:00')).toBeOnTheScreen()
    expect(screen.getByText('1. Nueva fecha')).toBeOnTheScreen()
    // Too far ahead to choose: the days start today
    expect(screen.getByTestId(`day-${today}`)).toBeChecked()
    await fireEvent.press(await screen.findByRole('radio', { name: '10:30' }))
    await fireEvent.press(screen.getByTestId('reschedule-submit'))

    expect(await screen.findByText('Cambiamos tu cita.')).toBeOnTheScreen()
    expect(sent).toEqual({ startsAt: `${today}T16:30:00.000Z` })
    expect(screen.getByText(appointmentDate(`${today}T16:30:00.000Z`, 'es'))).toBeOnTheScreen()
    expect(screen.getByText('10:30 (hora de la Ciudad de México)')).toBeOnTheScreen()
  })

  it('starts on the day of the appointment, without its own time', async () => {
    const tomorrow = addDays(today, 1)
    answerWith({ ...upcomingAppointment, startsAt: `${tomorrow}T15:00:00.000Z` })
    await openReschedule()

    expect(screen.getByTestId(`day-${tomorrow}`)).toBeChecked()
    expect(await screen.findByRole('radio', { name: '9:45' })).toBeOnTheScreen()
    expect(screen.queryByRole('radio', { name: '9:00' })).not.toBeOnTheScreen()
  })

  it('asks for a time, and explains why the appointment was not moved', async () => {
    server.use(
      http.patch('*/appointments/:id/reschedule', () => HttpResponse.json({}, { status: 409 })),
    )
    await openReschedule()
    await screen.findByRole('radio', { name: '9:45' })

    await fireEvent.press(screen.getByTestId('reschedule-submit'))
    expect(screen.getByText('Elige un horario.')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('radio', { name: '9:45' }))
    expect(screen.queryByText('Elige un horario.')).not.toBeOnTheScreen()
    await fireEvent.press(screen.getByTestId('reschedule-submit'))

    expect(
      await screen.findByText(
        'Alguien acaba de tomar ese horario, o ya tienes otra cita a esa hora. Elige otro horario.',
      ),
    ).toBeOnTheScreen()
    expect(await screen.findByRole('radio', { name: '9:45' })).not.toBeChecked()
  })

  it('keeps the time when the change fails otherwise', async () => {
    server.use(
      http.patch('*/appointments/:id/reschedule', () => HttpResponse.json({}, { status: 400 })),
    )
    await openReschedule()
    await fireEvent.press(await screen.findByRole('radio', { name: '9:45' }))

    await fireEvent.press(screen.getByTestId('reschedule-submit'))

    expect(
      await screen.findByText(
        'Ya no es posible cambiar esta cita: faltan menos de 2 horas o el horario no es válido.',
      ),
    ).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: '9:45' })).toBeChecked()
  })

  it('offers no new time once the appointment cannot be moved', async () => {
    const { store } = await openReschedule()

    await act(() =>
      store.dispatch(
        fetchAppointment.fulfilled(
          { ...upcomingAppointment, status: 'cancelled' },
          'request-1',
          upcomingAppointment.id,
        ),
      ),
    )

    expect(screen.getByText('Esta cita ya no se puede cambiar')).toBeOnTheScreen()
    expect(screen.queryByTestId('reschedule-submit')).not.toBeOnTheScreen()
  })

  it('reads the appointment when the store does not have it, and tries again', async () => {
    const { store } = await openReschedule()
    server.use(http.get('*/appointments/:id', () => HttpResponse.json({}, { status: 404 })))

    await act(() => store.dispatch(sessionExpired()))

    expect(await screen.findByText('No pudimos cargar tu cita')).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByTestId('reschedule-submit')).toBeOnTheScreen()
  })

  it('forgets the time when the day changes, and marks the service as Spanish in English', async () => {
    await openReschedule('en')
    await fireEvent.press(await screen.findByRole('radio', { name: '9:45 AM' }))

    await fireEvent.press(screen.getByTestId(`day-${addDays(today, 1)}`))

    expect(await screen.findByRole('radio', { name: '9:45 AM' })).not.toBeChecked()
    expect(screen.getByText('Ultrasonido')).toHaveProp('accessibilityLanguage', 'es')
  })
})
