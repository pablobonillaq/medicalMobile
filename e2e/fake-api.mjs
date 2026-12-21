// A stand-in for the Express API in the end-to-end tests (Maestro, e2e/), as in medical-web
// (scripts/fake-api.mjs): it answers only what the app asks for today, shaped like the real API;
// anything else is 404. The accounts are fictitious, like the ones in medical-api/requests.http
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const PORT = 3000
const TOKEN_TTL_MS = 60 * 60 * 1000

// Every account by its email, with its password.
const accounts = new Map([
  [
    'paciente@test.com',
    {
      user: { id: randomUUID(), email: 'paciente@test.com', role: 'patient', active: true },
      password: '12345678',
    },
  ],
  // A front desk account: the app sends it to the website
  [
    'recepcion@clinica.test',
    {
      user: { id: randomUUID(), email: 'recepcion@clinica.test', role: 'employee', active: true },
      password: '12345678',
    },
  ],
])

// The clinic's catalog, as medical-web's fake API has it (sorted as the API sorts it)
const service = (number, name, description, durationMinutes) => ({
  id: `0190a7b2-1111-7000-8000-00000000000${number}`,
  name,
  description,
  durationMinutes,
  active: true,
})
const services = [
  service(1, 'Consulta general', 'Valoración médica de primera vez o de seguimiento.', 30),
  service(2, 'Electrocardiograma', 'Registro de la actividad eléctrica del corazón.', 20),
  service(3, 'Pediatría', 'Consulta para niñas, niños y adolescentes.', 30),
  service(4, 'Ultrasonido', null, 45),
]
const offering = (...numbers) => numbers.map((number) => services[number - 1])
const doctor = (number, firstName, lastName, specialty, licenseNumber, serviceNumbers) => ({
  id: `0190a7b2-2222-7000-8000-00000000000${number}`,
  firstName,
  lastName,
  specialty,
  licenseNumber,
  services: offering(...serviceNumbers).map(({ id, name }) => ({ id, name })),
})
const doctors = [
  doctor(1, 'Ana', 'Garay', 'Medicina general', '12345678', [1, 2]),
  doctor(2, 'Sofía', 'Morales', 'Pediatría', '23456789', [1, 3]),
  doctor(3, 'Luis', 'Ruiz', 'Radiología', '7654321', [4]),
]

// The email of each session token. The tokens are not JWTs: the app never reads them
const sessions = new Map()

const answer = (status, body, headers = {}) => ({ status, body, headers })

const sessionUser = (request) => {
  const [, token] = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '') ?? []
  return accounts.get(sessions.get(token))?.user
}

// The appointments of the fictitious patient: one a week ahead at 9:00 at the clinic (15:00 UTC)
// and one in the past. Changes stay while the fake API runs
const appointmentOf = (id, startsAt, service, doctor, status) => ({
  id,
  status,
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + service.durationMinutes * 60_000).toISOString(),
  notes: null,
  service: { id: service.id, name: service.name, durationMinutes: service.durationMinutes },
  doctor: {
    id: doctor.id,
    firstName: doctor.firstName,
    lastName: doctor.lastName,
    specialty: doctor.specialty,
  },
  patient: { id: 'patient-1', firstName: 'Ana', lastName: 'López', phone: '+525512345678' },
})
const inAWeek = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
const appointments = [
  appointmentOf(
    '0190a7b2-4444-7000-8000-000000000001',
    `${inAWeek}T15:00:00.000Z`,
    services[3],
    doctors[2],
    'scheduled',
  ),
  appointmentOf(
    '0190a7b2-4444-7000-8000-000000000002',
    '2026-11-20T16:00:00.000Z',
    services[0],
    doctors[0],
    'completed',
  ),
]

// The patient's own appointments only, as the API: anyone else gets none
const myAppointment = (request, id) =>
  sessionUser(request)?.email === 'paciente@test.com'
    ? appointments.find((appointment) => appointment.id === id)
    : undefined

// Routes with an id in the path
const routesWithId = [
  {
    method: 'GET',
    path: /^\/appointments\/([^/]+)$/,
    handler: (request, id) => {
      const appointment = myAppointment(request, id)
      return appointment
        ? answer(200, { appointment })
        : answer(404, { error: 'Appointment not found' })
    },
  },
  {
    method: 'PATCH',
    path: /^\/appointments\/([^/]+)\/status$/,
    handler: (request, id, { status } = {}) => {
      const appointment = myAppointment(request, id)
      if (!appointment) return answer(404, { error: 'Appointment not found' })
      if (appointment.status !== 'scheduled') return answer(409, { error: 'Already changed' })
      appointment.status = status
      return answer(200, { appointment })
    },
  },
  {
    method: 'PATCH',
    path: /^\/appointments\/([^/]+)\/cancel$/,
    handler: (request, id) => {
      const appointment = myAppointment(request, id)
      if (!appointment) return answer(404, { error: 'Appointment not found' })
      appointment.status = 'cancelled'
      return answer(200, { appointment })
    },
  },
]

const routes = {
  'GET /health': () =>
    answer(200, {
      status: 'ok',
      database: 'up',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    }),

  // The public catalog
  'GET /services': () => answer(200, { services }),
  'GET /doctors': () => answer(200, { doctors }),

  // The patient's appointments: from= the upcoming ones, to= the past ones, in pages
  'GET /appointments': (request) => {
    const query = new URL(request.url, 'http://localhost').searchParams
    const from = query.get('from')
    const to = query.get('to')
    const page = Number(query.get('page') ?? 1)
    const pageSize = Number(query.get('pageSize') ?? 20)
    const mine = sessionUser(request)?.email === 'paciente@test.com' ? appointments : []
    const matching = mine
      .filter(({ startsAt }) => (!from || startsAt >= from) && (!to || startsAt < to))
      .sort((a, b) =>
        query.get('order') === 'desc'
          ? b.startsAt.localeCompare(a.startsAt)
          : a.startsAt.localeCompare(b.startsAt),
      )
    return answer(200, {
      appointments: matching.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: matching.length,
    })
  },

  // The mobile app's sign-in: the token in the body, not to be cached
  'POST /auth/token': (_request, { email, password }) => {
    const account = accounts.get(email)
    if (!account || account.password !== password) {
      return answer(401, { error: 'Invalid email or password' })
    }
    const token = randomUUID()
    sessions.set(token, email)
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString()
    return answer(200, { user: account.user, token, expiresAt }, { 'Cache-Control': 'no-store' })
  },

  'GET /auth/me': (request) => {
    const user = sessionUser(request)
    return user ? answer(200, { user }) : answer(401, { error: 'Invalid or expired session' })
  },

  // A patient account. The form already checked the fields; only the email must be new
  'POST /auth/register': (_request, { email, password, firstName, lastName, phone } = {}) => {
    if (!email || !password || !firstName || !lastName) {
      return answer(400, { error: 'Invalid request data' })
    }
    if (accounts.has(email)) return answer(409, { error: 'Email is already registered' })
    const user = { id: randomUUID(), email, role: 'patient', active: true }
    accounts.set(email, { user, password })
    return answer(201, { patient: { id: randomUUID(), firstName, lastName, phone, email } })
  },
}

const readJson = async (request) => {
  let text = ''
  for await (const chunk of request) text += chunk
  try {
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost')
  const route = routes[`${request.method} ${pathname}`]
  const withId = routesWithId
    .map(({ method, path, handler }) => ({
      handler,
      match: method === request.method && path.exec(pathname),
    }))
    .find(({ match }) => match)
  const { status, body, headers } = route
    ? await route(request, await readJson(request))
    : withId
      ? withId.handler(request, decodeURIComponent(withId.match[1]), await readJson(request))
      : answer(404, { error: 'Not found' })
  // Says that this is the fake API, so the tests never run against the real one by mistake
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'X-Fake-Api': 'medical-mobile',
    ...headers,
  })
  response.end(JSON.stringify(body))
})

server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Port ${PORT} is taken: stop medical-api (or whatever runs there) before the e2e tests`
      : error,
  )
  process.exit(1)
})

server.listen(PORT, () => console.log(`Fake API on http://localhost:${PORT}`))
