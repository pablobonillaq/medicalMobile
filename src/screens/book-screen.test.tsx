import { bookedAppointment } from '@mocks/appointments'
import { doctors } from '@mocks/catalog'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { fireEvent, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { addDays, clinicDate } from '@/config/clinic'
import { AppointmentsNavigator } from '@/navigation/appointments-navigator'
import type { BookingValues } from '@/store/booking-slice'
import { renderWithProviders } from '@/test/render'

// The fake API offers 9:00, 9:45 and 10:30 at the clinic every day (mocks/appointments.ts)
const today = clinicDate(new Date())

const openBooking = async (locale: 'es' | 'en' = 'es') => {
  const view = await renderWithProviders(
    <NavigationContainer>
      <AppointmentsNavigator />
    </NavigationContainer>,
    { locale },
  )
  await fireEvent.press(screen.getByTestId('appointments-book'))
  return view
}

// What the app sends to book, and the new appointment when the app reads it next
const rememberBooking = () => {
  let sent: BookingValues | undefined
  server.use(
    http.post('*/appointments', async ({ request }) => {
      sent = (await request.json()) as BookingValues
      return HttpResponse.json({ appointment: bookedAppointment(sent) }, { status: 201 })
    }),
    http.get('*/appointments/:id', () =>
      HttpResponse.json({ appointment: bookedAppointment(sent!) }),
    ),
  )
  return () => sent
}

// The first two steps: an ultrasound, with the only doctor who does them
const chooseUltrasound = async () => {
  await fireEvent.press(await screen.findByRole('radio', { name: 'Ultrasonido' }))
  await fireEvent.press(screen.getByRole('radio', { name: 'Luis Ruiz' }))
  return screen.findByRole('radio', { name: '9:45' })
}

describe('BookScreen', () => {
  it('books in three steps: the service, the doctor and the day, and the time, with notes', async () => {
    const sent = rememberBooking()
    await openBooking()

    expect(await screen.findByText('1. Servicio')).toBeOnTheScreen()
    expect(screen.queryByText('2. Médico y fecha')).not.toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('radio', { name: 'Ultrasonido' }))
    expect(screen.getByText('2. Médico y fecha')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('radio', { name: 'Luis Ruiz' }))

    expect(screen.getByRole('radio', { name: /de \d{4}$/, checked: true })).toBeOnTheScreen()
    expect(await screen.findByRole('radio', { name: '9:00' })).toBeOnTheScreen()
    expect(screen.getByText('Horas de la clínica, en la Ciudad de México.')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('radio', { name: '9:45' }))
    await fireEvent.changeText(screen.getByLabelText('Notas para el médico'), ' Dolor abdominal ')
    await fireEvent.press(screen.getByTestId('book-submit'))

    expect(await screen.findByText('Tu cita quedó agendada.')).toBeOnTheScreen()
    expect(sent()).toEqual({
      doctorId: doctors[2].id,
      serviceId: '0190a7b2-1111-7000-8000-000000000004',
      startsAt: `${today}T15:45:00.000Z`,
      notes: 'Dolor abdominal',
    })
    expect(screen.getByText('Dolor abdominal')).toBeOnTheScreen()
  })

  it('asks for a time before booking, and sends no notes when there are none', async () => {
    const sent = rememberBooking()
    await openBooking()
    await chooseUltrasound()

    await fireEvent.press(screen.getByTestId('book-submit'))
    expect(screen.getByText('Elige un horario.')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('radio', { name: '9:00' }))
    expect(screen.queryByText('Elige un horario.')).not.toBeOnTheScreen()
    await fireEvent.press(screen.getByTestId('book-submit'))

    expect(await screen.findByText('Tu cita quedó agendada.')).toBeOnTheScreen()
    expect(sent()).not.toHaveProperty('notes')
  })

  it('forgets the time when the day, the doctor or the service changes', async () => {
    let dates: (string | null)[] = []
    server.use(
      http.get('*/availability', ({ request }) => {
        dates = [...dates, new URL(request.url).searchParams.get('date')]
      }),
    )
    await openBooking()
    await chooseUltrasound()
    await fireEvent.press(screen.getByRole('radio', { name: '9:45' }))

    await fireEvent.press(screen.getByTestId(`day-${addDays(today, 1)}`))
    expect(await screen.findByRole('radio', { name: '9:45' })).not.toBeChecked()
    expect(dates).toEqual([today, addDays(today, 1)])

    await fireEvent.press(screen.getByRole('radio', { name: 'Consulta general' }))
    expect(screen.queryByText('3. Horario')).not.toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: 'Ana Garay' })).not.toBeChecked()
  })

  it('says when no doctor offers the service', async () => {
    server.use(http.get('*/doctors', () => HttpResponse.json({ doctors: [doctors[0]] })))
    await openBooking()

    await fireEvent.press(await screen.findByRole('radio', { name: 'Pediatría' }))

    expect(
      screen.getByText('Por ahora ningún médico ofrece este servicio. Elige otro.'),
    ).toBeOnTheScreen()
  })

  it('says when the doctor has no free times that day', async () => {
    server.use(
      http.get('*/availability', () =>
        HttpResponse.json({ date: today, timeZone: 'America/Mexico_City', slots: [] }),
      ),
    )
    await openBooking()
    await fireEvent.press(await screen.findByRole('radio', { name: 'Ultrasonido' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Luis Ruiz' }))

    expect(
      await screen.findByText('No hay horarios libres ese día. Prueba con otra fecha.'),
    ).toBeOnTheScreen()
  })

  it('says when the API does not accept the day', async () => {
    server.use(http.get('*/availability', () => HttpResponse.json({}, { status: 400 })))
    await openBooking()
    await fireEvent.press(await screen.findByRole('radio', { name: 'Ultrasonido' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Luis Ruiz' }))

    expect(await screen.findByText(/^Elige una fecha entre hoy y el /)).toBeOnTheScreen()
  })

  it('says when the times cannot be read, and tries again', async () => {
    server.use(http.get('*/availability', () => HttpResponse.json({}, { status: 500 })))
    await openBooking()
    await fireEvent.press(await screen.findByRole('radio', { name: 'Ultrasonido' }))
    await fireEvent.press(screen.getByRole('radio', { name: 'Luis Ruiz' }))

    expect(
      await screen.findByText('No pudimos cargar la información para agendar'),
    ).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('radio', { name: '9:00' })).toBeOnTheScreen()
  })

  it('reads the times again when someone took the chosen one first', async () => {
    let reads = 0
    server.use(
      http.get('*/availability', () => {
        reads += 1
      }),
      http.post('*/appointments', () => HttpResponse.json({}, { status: 409 })),
    )
    await openBooking()
    await chooseUltrasound()
    await fireEvent.press(screen.getByRole('radio', { name: '9:45' }))

    await fireEvent.press(screen.getByTestId('book-submit'))

    expect(await screen.findByText('No pudimos agendar tu cita')).toBeOnTheScreen()
    expect(
      screen.getByText(
        'Alguien acaba de tomar ese horario, o ya tienes una cita a esa hora. Elige otro horario.',
      ),
    ).toBeOnTheScreen()
    expect(await screen.findByRole('radio', { name: '9:45' })).not.toBeChecked()
    expect(reads).toBe(2)
  })

  it('keeps the time when the booking fails otherwise', async () => {
    server.use(http.post('*/appointments', () => HttpResponse.error()))
    await openBooking()
    await chooseUltrasound()
    await fireEvent.press(screen.getByRole('radio', { name: '9:45' }))

    await fireEvent.press(screen.getByTestId('book-submit'))

    expect(
      await screen.findByText(
        'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.',
      ),
    ).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: '9:45' })).toBeChecked()
  })

  it('says when the services cannot be read, and reads them again', async () => {
    server.use(http.get('*/services', () => HttpResponse.json({}, { status: 500 })))
    await openBooking()

    expect(
      await screen.findByText('No pudimos cargar la información para agendar'),
    ).toBeOnTheScreen()
    server.resetHandlers()
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('radio', { name: 'Ultrasonido' })).toBeOnTheScreen()
    await fireEvent(screen.getByTestId('book-screen'), 'refresh')
    expect(await screen.findByRole('radio', { name: 'Ultrasonido' })).toBeOnTheScreen()
  })

  it('marks the services as Spanish in English', async () => {
    await openBooking('en')

    expect(await screen.findByRole('radio', { name: 'Ultrasonido' })).toHaveProp(
      'accessibilityLanguage',
      'es',
    )
  })
})
