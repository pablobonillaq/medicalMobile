import { http, HttpResponse } from 'msw'
import type { BookingValues } from '@/store/booking-slice'
import { availabilityOn, bookedAppointment, myAppointments } from './appointments'
import { doctors, services } from './catalog'
import { testAttachmentPage, testAttachments, testMedicalHistory } from './medical-records'
import { testAccessLog, testProfile } from './patients'

// The patient of the fake API: signs in with this email and password (fictitious data)
export const testPatient = {
  user: { id: 'user-1', email: 'ana@test.com', role: 'patient' as const },
  password: 'test-password',
  // The session token the fake API gives, and the only one /auth/me accepts
  token: 'header.payload.signature',
}

// A form a request sent, as the tests read it. React Native's FormData type only writes; the tests
// run in Node.js, whose FormData also reads
type ReadableForm = { get: (name: string) => unknown; has: (name: string) => boolean }

export const readForm = async (request: Request) =>
  (await request.clone().formData()) as unknown as ReadableForm

const inAnHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString()

// The default answers of the fake API, shaped like the real Express API. A test that needs
// another answer replaces one with server.use(...) for that test only. "*/health" matches the
// path on any origin. The app calls the API directly, so the paths have no /api in front, unlike
// the browser in medical-web
export const handlers = [
  http.get('*/health', () =>
    HttpResponse.json({
      status: 'ok',
      database: 'up',
      uptime: 120,
      timestamp: '2026-11-18T10:00:00.000Z',
    }),
  ),

  // The mobile app's sign-in: the token in the body (no cookie)
  http.post('*/auth/token', async ({ request }) => {
    const { email, password } = (await request.json()) as { email?: string; password?: string }
    if (email !== testPatient.user.email || password !== testPatient.password) {
      return HttpResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }
    return HttpResponse.json({
      user: { ...testPatient.user, active: true },
      token: testPatient.token,
      expiresAt: inAnHour(),
    })
  }),

  http.get('*/auth/me', ({ request }) => {
    if (request.headers.get('authorization') !== `Bearer ${testPatient.token}`) {
      return HttpResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }
    return HttpResponse.json({ user: { ...testPatient.user, active: true } })
  }),

  http.post('*/auth/register', async ({ request }) => {
    const { email } = (await request.json()) as { email: string }
    if (email === testPatient.user.email) {
      return HttpResponse.json({ error: 'Email is already registered' }, { status: 409 })
    }
    return HttpResponse.json(
      { patient: { id: 'patient-2', email, hasAccount: true } },
      { status: 201 },
    )
  }),

  // The public catalog
  http.get('*/services', () => HttpResponse.json({ services })),
  http.get('*/doctors', () => HttpResponse.json({ doctors })),

  // The fictitious patient's appointments: from= the upcoming ones, to= the past ones, in pages
  http.get('*/appointments', ({ request }) => {
    const query = new URL(request.url).searchParams
    const from = query.get('from')
    const to = query.get('to')
    const page = Number(query.get('page') ?? 1)
    const pageSize = Number(query.get('pageSize') ?? 20)
    const matching = myAppointments
      .filter(({ startsAt }) => (from ? startsAt >= from : true) && (to ? startsAt < to : true))
      .sort((a, b) =>
        query.get('order') === 'desc'
          ? b.startsAt.localeCompare(a.startsAt)
          : a.startsAt.localeCompare(b.startsAt),
      )
    return HttpResponse.json({
      appointments: matching.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: matching.length,
    })
  }),
  http.get('*/appointments/:id', ({ params }) => {
    const appointment = myAppointments.find(({ id }) => id === params.id)
    return appointment
      ? HttpResponse.json({ appointment })
      : HttpResponse.json({ error: 'Appointment not found' }, { status: 404 })
  }),
  http.patch('*/appointments/:id/status', async ({ params, request }) => {
    const { status } = (await request.json()) as { status: string }
    const appointment = myAppointments.find(({ id }) => id === params.id)
    return HttpResponse.json({ appointment: { ...appointment, status } })
  }),
  http.patch('*/appointments/:id/cancel', ({ params }) => {
    const appointment = myAppointments.find(({ id }) => id === params.id)
    return HttpResponse.json({ appointment: { ...appointment, status: 'cancelled' } })
  }),

  // Booking and moving: the same free times every day
  http.get('*/availability', ({ request }) =>
    HttpResponse.json(availabilityOn(new URL(request.url).searchParams.get('date')!)),
  ),
  http.post('*/appointments', async ({ request }) =>
    HttpResponse.json(
      { appointment: bookedAppointment((await request.json()) as BookingValues) },
      { status: 201 },
    ),
  ),
  http.patch('*/appointments/:id/reschedule', async ({ params, request }) => {
    const { startsAt } = (await request.json()) as { startsAt: string }
    const appointment = myAppointments.find(({ id }) => id === params.id)!
    const endsAt = new Date(
      Date.parse(startsAt) + appointment.service.durationMinutes * 60_000,
    ).toISOString()
    return HttpResponse.json({
      appointment: { ...appointment, startsAt, endsAt, status: 'scheduled' },
    })
  }),

  // The patient's profile, and who opened their record
  http.get('*/patients/me', () => HttpResponse.json({ patient: testProfile })),
  http.get('*/patients/me/access-log', () => HttpResponse.json(testAccessLog)),
  http.patch('*/patients/:id', async ({ request }) =>
    HttpResponse.json({
      patient: {
        ...testProfile,
        ...((await request.json()) as object),
        updatedAt: new Date().toISOString(),
      },
    }),
  ),

  // The patient's record: the medical history, and the files with each one's content
  http.get('*/patients/:id/medical-history', () =>
    HttpResponse.json({ medicalHistory: testMedicalHistory }),
  ),
  http.get('*/patients/:id/attachments', () => HttpResponse.json(testAttachmentPage)),
  http.get('*/patients/:id/attachments/:attachmentId/download', () =>
    HttpResponse.text('%PDF-1.7 (fictitious content)'),
  ),
  // A new file of the patient, to review: its category and description from the form
  http.post('*/patients/:id/attachments', async ({ request }) => {
    const form = await readForm(request)
    return HttpResponse.json(
      {
        attachment: {
          ...testAttachments[0],
          id: '0190a7b2-9999-7000-8000-000000000003',
          category: form.get('category'),
          description: form.get('description'),
          originalName: 'receta.pdf',
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 },
    )
  }),
]
