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

// Booking and moving: 9:00, 9:45 and 10:30 at the clinic every day (15:00 UTC and on, UTC-6 all
// year), from today to 90 days ahead, except the times the doctor already has an appointment
const MAX_DAYS_AHEAD = 90
const clinicDate = (moment) =>
  moment.toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' })
const bookable = (date) => {
  const today = clinicDate(new Date())
  const last = clinicDate(new Date(Date.now() + MAX_DAYS_AHEAD * 86_400_000))
  return /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') && date >= today && date <= last
}
const active = ({ status }) => status === 'scheduled' || status === 'confirmed'
const taken = (doctorId, startsAt) =>
  appointments.some(
    (appointment) =>
      active(appointment) &&
      appointment.doctor.id === doctorId &&
      appointment.startsAt === startsAt,
  )
const slotsOn = (date, doctorId) =>
  [
    ['15:00', '15:45', '09:00'],
    ['15:45', '16:30', '09:45'],
    ['16:30', '17:15', '10:30'],
  ]
    .map(([starts, ends, time]) => ({
      startsAt: `${date}T${starts}:00.000Z`,
      endsAt: `${date}T${ends}:00.000Z`,
      time,
    }))
    .filter(({ startsAt }) => !taken(doctorId, startsAt))
const isFreeSlot = (doctorId, startsAt) =>
  bookable(startsAt?.slice(0, 10)) &&
  slotsOn(startsAt.slice(0, 10), doctorId).some((slot) => slot.startsAt === startsAt)

// The profile of each patient account by its email, as GET /patients/me answers it. Changes stay
// while the fake API runs
const profileOf = ({ email, firstName, lastName, phone, birthDate = '1990-05-21' }) => ({
  id: randomUUID(),
  firstName,
  lastName,
  birthDate,
  phone: phone.startsWith('+') ? phone : `+52${phone.slice(-10)}`,
  contactEmail: null,
  email,
  emailRemindersOptIn: true,
  whatsappOptIn: false,
  updatedAt: new Date().toISOString(),
})
const profiles = new Map([
  [
    'paciente@test.com',
    profileOf({
      email: 'paciente@test.com',
      firstName: 'Ana',
      lastName: 'López',
      phone: '+525512345678',
    }),
  ],
])
const myProfile = (request) => profiles.get(sessionUser(request)?.email)

// Who opened the test patient's record: a doctor, by name, and the front desk, by role only
const accessLog = [
  {
    id: randomUUID(),
    action: 'read',
    resource: 'medical_history',
    resourceId: null,
    createdAt: '2026-11-20T16:05:00.000Z',
    actor: { role: 'doctor', name: 'Ana Garay' },
  },
  {
    id: randomUUID(),
    action: 'denied',
    resource: 'clinical_note',
    resourceId: randomUUID(),
    createdAt: '2026-11-19T21:30:00.000Z',
    actor: { role: 'employee', name: null },
  },
]

// The test patient's record: her medical history, recorded by Ana Garay, and two files, a lab
// result she uploaded and an ultrasound of Luis Ruiz. Other patients have nothing recorded yet
const medicalHistoryOf = (patientId) => ({
  id: randomUUID(),
  patientId,
  bloodType: 'O+',
  allergies: 'Polen',
  chronicConditions: null,
  currentMedications: 'Loratadina en primavera',
  surgicalHistory: null,
  familyHistory: 'Diabetes tipo 2 (madre)',
  updatedAt: '2026-11-20T16:20:00.000Z',
  updatedBy: { userId: randomUUID(), name: 'Ana Garay' },
})
const attachmentsOf = (patientId) => [
  {
    id: '0190a7b2-9999-7000-8000-000000000002',
    patientId,
    clinicalNoteId: null,
    category: 'lab_result',
    description: 'Biometría hemática de noviembre',
    originalName: 'biometria.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 250_880,
    status: 'pending_review',
    reviewedAt: null,
    voidedAt: null,
    voidReason: null,
    createdAt: '2026-12-02T18:30:00.000Z',
    uploadedBy: { id: randomUUID(), role: 'patient', name: null },
  },
  {
    id: '0190a7b2-9999-7000-8000-000000000001',
    patientId,
    clinicalNoteId: null,
    category: 'imaging',
    description: null,
    originalName: 'ultrasonido-abdominal.png',
    mimeType: 'image/png',
    sizeBytes: 1_887_437,
    status: 'reviewed',
    reviewedAt: '2026-11-26T15:45:00.000Z',
    voidedAt: null,
    voidReason: null,
    createdAt: '2026-11-26T15:45:00.000Z',
    uploadedBy: { id: randomUUID(), role: 'doctor', name: 'Luis Ruiz' },
  },
]
// The record of the patient in the path, only to herself: anyone else gets a 404, as in the API
const myRecord = (request, patientId) => {
  const profile = myProfile(request)
  return profile?.id === patientId ? profile : undefined
}
const isTestPatient = (profile) => profile.email === 'paciente@test.com'
// The files each patient uploads, the newest first. They stay while the fake API runs
const uploads = new Map()
// The API's rules for a file: 10 MB at most, a PDF or an image it takes
const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
// The content of every file: a 1x1 PNG, enough for a viewer to open
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==',
  'base64',
)

// Routes with an id in the path
const routesWithId = [
  {
    method: 'GET',
    path: /^\/patients\/([^/]+)\/medical-history$/,
    handler: (request, id) => {
      const profile = myRecord(request, id)
      if (!profile) return answer(404, { error: 'Patient not found' })
      return answer(200, { medicalHistory: isTestPatient(profile) ? medicalHistoryOf(id) : null })
    },
  },
  {
    method: 'GET',
    path: /^\/patients\/([^/]+)\/attachments$/,
    handler: (request, id) => {
      const profile = myRecord(request, id)
      if (!profile) return answer(404, { error: 'Patient not found' })
      const attachments = [
        ...(uploads.get(id) ?? []),
        ...(isTestPatient(profile) ? attachmentsOf(id) : []),
      ]
      return answer(200, { attachments, page: 1, pageSize: 10, total: attachments.length })
    },
  },
  // A file the patient uploads, as multipart/form-data: the file, its category and description
  {
    method: 'POST',
    path: /^\/patients\/([^/]+)\/attachments$/,
    handler: async (request, id) => {
      const profile = myRecord(request, id)
      if (!profile) return answer(404, { error: 'Patient not found' })
      const form = await new Response(request.rawBody, {
        headers: { 'Content-Type': request.headers['content-type'] ?? '' },
      })
        .formData()
        .catch(() => undefined)
      const file = form?.get('file')
      if (!file || typeof file === 'string') return answer(400, { error: 'Invalid request data' })
      if (file.size > MAX_FILE_SIZE) return answer(413, { error: 'File too large' })
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        return answer(415, { error: 'Unsupported file type' })
      }
      const attachment = {
        id: randomUUID(),
        patientId: id,
        clinicalNoteId: null,
        category: form.get('category') ?? 'other',
        description: form.get('description') || null,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        status: 'pending_review',
        reviewedAt: null,
        voidedAt: null,
        voidReason: null,
        createdAt: new Date().toISOString(),
        uploadedBy: { id: sessionUser(request).id, role: 'patient', name: null },
      }
      uploads.set(id, [attachment, ...(uploads.get(id) ?? [])])
      return answer(201, { attachment })
    },
  },
  // The file itself, not JSON
  {
    method: 'GET',
    path: /^\/patients\/([^/]+)\/attachments\/[^/]+\/download$/,
    handler: (request, id) =>
      myRecord(request, id)
        ? answer(200, PNG, { 'Content-Type': 'image/png' })
        : answer(404, { error: 'Attachment not found' }),
  },
  // The patient's own profile only, with the fields the app sends (already checked by it)
  {
    method: 'PATCH',
    path: /^\/patients\/([^/]+)$/,
    handler: (request, id, values = {}) => {
      const profile = myProfile(request)
      if (!profile || profile.id !== id) return answer(403, { error: 'Forbidden' })
      Object.assign(profile, values, {
        phone: `+52${String(values.phone ?? profile.phone).slice(-10)}`,
        updatedAt: new Date().toISOString(),
      })
      return answer(200, { patient: profile })
    },
  },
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
    path: /^\/appointments\/([^/]+)\/reschedule$/,
    handler: (request, id, { startsAt } = {}) => {
      const appointment = myAppointment(request, id)
      if (!appointment) return answer(404, { error: 'Appointment not found' })
      if (!active(appointment)) return answer(409, { error: 'Already changed' })
      if (!isFreeSlot(appointment.doctor.id, startsAt)) {
        return answer(409, { error: 'The time is no longer available' })
      }
      const service = services.find(({ id: serviceId }) => serviceId === appointment.service.id)
      Object.assign(appointment, {
        startsAt,
        endsAt: new Date(Date.parse(startsAt) + service.durationMinutes * 60_000).toISOString(),
        status: 'scheduled',
      })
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

  // The signed-in patient's profile, and who opened their record
  'GET /patients/me': (request) => {
    const patient = myProfile(request)
    return patient ? answer(200, { patient }) : answer(403, { error: 'Forbidden' })
  },
  'GET /patients/me/access-log': (request) => {
    const patient = myProfile(request)
    if (!patient) return answer(403, { error: 'Forbidden' })
    const entries = patient.email === 'paciente@test.com' ? accessLog : []
    return answer(200, { entries, page: 1, pageSize: 20, total: entries.length })
  },

  // The free times of a doctor for a service on a date
  'GET /availability': (request) => {
    if (!sessionUser(request)) return answer(401, { error: 'Authentication required' })
    const query = new URL(request.url, 'http://localhost').searchParams
    const date = query.get('date')
    if (!bookable(date)) return answer(400, { error: 'Invalid date' })
    return answer(200, {
      date,
      timeZone: 'America/Mexico_City',
      durationMinutes: 45,
      slots: slotsOn(date, query.get('doctorId')),
    })
  },

  // A new appointment of the fictitious patient, at one of the free times
  'POST /appointments': (request, { doctorId, serviceId, startsAt, notes } = {}) => {
    if (sessionUser(request)?.email !== 'paciente@test.com') {
      return answer(403, { error: 'Only the test patient books here' })
    }
    const doctor = doctors.find(({ id }) => id === doctorId)
    const service = services.find(({ id }) => id === serviceId)
    if (!doctor || !service) return answer(400, { error: 'Invalid request data' })
    if (!isFreeSlot(doctorId, startsAt)) {
      return answer(409, { error: 'The time is no longer available' })
    }
    const appointment = {
      ...appointmentOf(randomUUID(), startsAt, service, doctor, 'scheduled'),
      notes: notes ?? null,
    }
    appointments.push(appointment)
    return answer(201, { appointment })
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
  'POST /auth/register': (
    _request,
    { email, password, firstName, lastName, phone, birthDate } = {},
  ) => {
    if (!email || !password || !firstName || !lastName || !phone) {
      return answer(400, { error: 'Invalid request data' })
    }
    if (accounts.has(email)) return answer(409, { error: 'Email is already registered' })
    const user = { id: randomUUID(), email, role: 'patient', active: true }
    accounts.set(email, { user, password })
    const patient = profileOf({ email, firstName, lastName, phone, birthDate })
    profiles.set(email, patient)
    return answer(201, { patient })
  },
}

// The body of a request as JSON. Its bytes stay in request.rawBody, for a form with a file
const readJson = async (request) => {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  request.rawBody = Buffer.concat(chunks)
  try {
    return request.rawBody.length ? JSON.parse(request.rawBody.toString()) : undefined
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
      ? await withId.handler(request, decodeURIComponent(withId.match[1]), await readJson(request))
      : answer(404, { error: 'Not found' })
  // Says that this is the fake API, so the tests never run against the real one by mistake
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'X-Fake-Api': 'medical-mobile',
    ...headers,
  })
  response.end(Buffer.isBuffer(body) ? body : JSON.stringify(body))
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
