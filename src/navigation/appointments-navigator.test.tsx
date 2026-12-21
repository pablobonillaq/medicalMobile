import { pastAppointment, upcomingAppointment } from '@mocks/appointments'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { fireEvent, screen, within } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import type { Appointment } from '@/appointments/types'
import { renderWithProviders } from '@/test/render'
import { AppointmentsNavigator } from './appointments-navigator'

const renderAppointments = (locale: 'es' | 'en' = 'es') =>
  renderWithProviders(
    <NavigationContainer>
      <AppointmentsNavigator />
    </NavigationContainer>,
    { locale },
  )

// The API's answer for the lists: the upcoming ones (from=) and the past ones (to=)
const answerLists = (upcoming: Appointment[], past: Appointment[], pastTotal = past.length) =>
  server.use(
    http.get('*/appointments', ({ request }) => {
      const query = new URL(request.url).searchParams
      const isPast = query.has('to')
      return HttpResponse.json({
        appointments: isPast ? past : upcoming,
        page: Number(query.get('page')),
        pageSize: 10,
        total: isPast ? pastTotal : upcoming.length,
      })
    }),
  )

// The upcoming appointment is on November 26, 2030 at 9:00 at the clinic (15:00 UTC)
const upcomingName = /martes, 26 de noviembre de 2030, 9:00/

const openUpcoming = async () => {
  await renderAppointments()
  await fireEvent.press(await screen.findByRole('button', { name: upcomingName }))
  return screen.findByText('Ultrasonido')
}

describe('AppointmentsNavigator', () => {
  describe('the list', () => {
    it('shows the upcoming and the past appointments, each one with what, who and its status', async () => {
      await renderAppointments()

      expect(screen.getByRole('header', { name: 'Mis citas' })).toBeOnTheScreen()
      const upcoming = await screen.findByRole('button', { name: upcomingName })
      expect(upcoming).toHaveAccessibleName(
        'martes, 26 de noviembre de 2030, 9:00. Ultrasonido, Luis Ruiz. Agendada',
      )
      expect(
        screen.getByRole('button', { name: /^viernes, 20 de noviembre de 2026, 10:00/ }),
      ).toBeOnTheScreen()
      expect(screen.getByText('Atendida')).toBeOnTheScreen()
    })

    it('says when there are none yet', async () => {
      answerLists([], [])
      await renderAppointments()

      expect(await screen.findByText('No tienes citas próximas.')).toBeOnTheScreen()
      expect(screen.getByText('Todavía no tienes citas anteriores.')).toBeOnTheScreen()
    })

    it('reads the older ones a page at a time', async () => {
      answerLists([upcomingAppointment], [pastAppointment], 11)
      await renderAppointments()
      const older = await screen.findByRole('button', { name: 'Más antiguas' })
      answerLists(
        [upcomingAppointment],
        [{ ...pastAppointment, id: 'older', startsAt: '2026-10-01T16:00:00.000Z' }],
        11,
      )

      await fireEvent.press(older)

      expect(
        await screen.findByRole('button', { name: /^jueves, 1 de octubre de 2026/ }),
      ).toBeOnTheScreen()
    })

    it('says when the API cannot give them, and tries again', async () => {
      server.use(
        http.get('*/appointments', () => HttpResponse.json({ error: 'Failed' }, { status: 500 })),
      )
      await renderAppointments()

      const retries = await screen.findAllByRole('button', { name: 'Reintentar' })
      expect(screen.getAllByText('No pudimos cargar tus citas')).toHaveLength(2)

      server.resetHandlers()
      for (const retry of retries) await fireEvent.press(retry)

      expect(await screen.findByRole('button', { name: upcomingName })).toBeOnTheScreen()
      expect(screen.queryByText('No pudimos cargar tus citas')).not.toBeOnTheScreen()
    })

    it('reads them again when pulled down', async () => {
      await renderAppointments()
      await screen.findByRole('button', { name: upcomingName })
      answerLists([{ ...upcomingAppointment, status: 'confirmed' }], [pastAppointment])

      await fireEvent(screen.getByTestId('appointments-screen'), 'refresh')

      expect(await screen.findByText('Confirmada')).toBeOnTheScreen()
    })
  })

  describe('one appointment', () => {
    it('says what, who and when, at the clinic’s time', async () => {
      await openUpcoming()

      expect(screen.getByText('Luis Ruiz')).toBeOnTheScreen()
      expect(screen.getByText('martes, 26 de noviembre de 2030')).toBeOnTheScreen()
      expect(screen.getByText('9:00 (hora de la Ciudad de México)')).toBeOnTheScreen()
      expect(screen.getByText('45 minutos')).toBeOnTheScreen()
      expect(screen.getByText('Agendada')).toBeOnTheScreen()
    })

    it('shows its notes, and marks the service as Spanish in English', async () => {
      server.use(
        http.get('*/appointments/:id', () =>
          HttpResponse.json({ appointment: { ...upcomingAppointment, notes: 'Llegar en ayunas' } }),
        ),
      )
      await renderAppointments('en')
      await fireEvent.press(await screen.findByRole('button', { name: /November 26, 2030/ }))

      expect(await screen.findByText('Llegar en ayunas')).toBeOnTheScreen()
      expect(screen.getByText('Ultrasonido')).toHaveProp('accessibilityLanguage', 'es')
    })

    it('confirms the attendance', async () => {
      await openUpcoming()

      await fireEvent.press(screen.getByRole('button', { name: 'Confirmar asistencia' }))

      expect(await screen.findByText('Confirmamos tu asistencia.')).toBeOnTheScreen()
      expect(screen.getByText('Confirmada')).toBeOnTheScreen()
      expect(screen.queryByRole('button', { name: 'Confirmar asistencia' })).not.toBeOnTheScreen()
    })

    it('explains why a change was not made', async () => {
      server.use(
        http.patch('*/appointments/:id/status', () => HttpResponse.json({}, { status: 409 })),
      )
      await openUpcoming()

      await fireEvent.press(screen.getByRole('button', { name: 'Confirmar asistencia' }))

      expect(
        await screen.findByText('La cita cambió mientras tanto. Ya ves su estado actual.'),
      ).toBeOnTheScreen()
    })

    it('cancels it, with a reason of at least 3 characters or none', async () => {
      let sent: unknown
      server.use(
        http.patch('*/appointments/:id/cancel', async ({ request }) => {
          sent = await request.json()
          return HttpResponse.json({ appointment: { ...upcomingAppointment, status: 'cancelled' } })
        }),
      )
      await openUpcoming()

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }))
      const dialog = screen.getByTestId('cancel-dialog')
      expect(within(dialog).getByText('¿Cancelar esta cita?')).toBeOnTheScreen()
      expect(
        within(dialog).getByText(/del martes, 26 de noviembre de 2030 a las 9:00/),
      ).toBeOnTheScreen()

      await fireEvent.changeText(within(dialog).getByLabelText('Motivo'), 'no')
      await fireEvent.press(within(dialog).getByRole('button', { name: 'Sí, cancelar' }))
      expect(
        within(dialog).getByText('Escribe al menos 3 caracteres, o déjalo vacío.'),
      ).toBeOnTheScreen()

      await fireEvent.changeText(within(dialog).getByLabelText('Motivo'), ' Tengo otro compromiso ')
      await fireEvent.press(within(dialog).getByRole('button', { name: 'Sí, cancelar' }))

      expect(await screen.findByText('Cancelamos tu cita.')).toBeOnTheScreen()
      expect(sent).toEqual({ reason: 'Tengo otro compromiso' })
      expect(screen.getByText('Cancelada')).toBeOnTheScreen()
      expect(screen.queryByRole('button', { name: 'Cancelar cita' })).not.toBeOnTheScreen()
    })

    it('cancels without a reason, or keeps the appointment', async () => {
      await openUpcoming()

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }))
      await fireEvent.press(screen.getByRole('button', { name: 'Conservar cita' }))
      expect(screen.queryByText('¿Cancelar esta cita?')).not.toBeOnTheScreen()

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }))
      await fireEvent(screen.getByTestId('cancel-dialog'), 'requestClose')
      expect(screen.queryByText('¿Cancelar esta cita?')).not.toBeOnTheScreen()

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }))
      await fireEvent.press(screen.getByRole('button', { name: 'Sí, cancelar' }))
      expect(await screen.findByText('Cancelamos tu cita.')).toBeOnTheScreen()
    })

    it('says in the dialog why the appointment was not cancelled', async () => {
      server.use(
        http.patch('*/appointments/:id/cancel', () => HttpResponse.json({}, { status: 400 })),
      )
      await openUpcoming()

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar cita' }))
      await fireEvent.press(screen.getByRole('button', { name: 'Sí, cancelar' }))

      expect(
        await within(screen.getByTestId('cancel-dialog')).findByText(
          'Ya no es posible hacer este cambio: faltan menos de 2 horas o la cita ya empezó.',
        ),
      ).toBeOnTheScreen()
    })

    it('sends the patient to call the clinic when the appointment is less than 2 hours away', async () => {
      const soon = {
        ...upcomingAppointment,
        startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        status: 'confirmed' as const,
      }
      answerLists([soon], [])
      server.use(http.get('*/appointments/:id', () => HttpResponse.json({ appointment: soon })))
      await renderAppointments()
      await fireEvent.press(await screen.findByRole('button', { name: /Ultrasonido/ }))

      expect(
        await screen.findByText(
          'Faltan menos de 2 horas para tu cita. Para cancelarla o cambiarla, llama a la clínica.',
        ),
      ).toBeOnTheScreen()
      expect(screen.queryByRole('button', { name: 'Cancelar cita' })).not.toBeOnTheScreen()
    })

    it('offers nothing to do with a past appointment', async () => {
      await renderAppointments()
      await fireEvent.press(
        await screen.findByRole('button', { name: /^viernes, 20 de noviembre/ }),
      )

      expect(await screen.findByText('Atendida')).toBeOnTheScreen()
      expect(screen.queryByRole('header', { name: 'Tu asistencia' })).not.toBeOnTheScreen()
    })

    it('says when it cannot be read, and tries again', async () => {
      server.use(
        http.get('*/appointments/:id', () =>
          HttpResponse.json({ error: 'Not found' }, { status: 404 }),
        ),
      )
      await renderAppointments()
      await fireEvent.press(await screen.findByRole('button', { name: upcomingName }))

      expect(await screen.findByText('No pudimos cargar tu cita')).toBeOnTheScreen()

      server.resetHandlers()
      await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))
      expect(await screen.findByText('9:00 (hora de la Ciudad de México)')).toBeOnTheScreen()
    })

    it('reads it again when pulled down', async () => {
      await openUpcoming()
      server.use(
        http.get('*/appointments/:id', () =>
          HttpResponse.json({ appointment: { ...upcomingAppointment, status: 'confirmed' } }),
        ),
      )

      await fireEvent(screen.getByTestId('appointment-screen'), 'refresh')

      expect(await screen.findByText('Confirmada')).toBeOnTheScreen()
    })
  })
})
