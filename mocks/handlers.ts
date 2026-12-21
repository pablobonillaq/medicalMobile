import { http, HttpResponse } from 'msw'
import { doctors, services } from './catalog'

// The patient of the fake API: signs in with this email and password (fictitious data)
export const testPatient = {
  user: { id: 'user-1', email: 'ana@test.com', role: 'patient' as const },
  password: 'test-password',
  // The session token the fake API gives, and the only one /auth/me accepts
  token: 'header.payload.signature',
}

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
]
