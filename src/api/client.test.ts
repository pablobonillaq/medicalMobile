import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import { FileSystem } from 'react-native-file-access'
import {
  ApiError,
  apiDownload,
  apiRequest,
  setSessionRejectedHandler,
  setSessionToken,
} from './client'

// Catches the ApiError a request throws, to check its fields
const failure = (request: Promise<unknown>) =>
  request.then(
    () => {
      throw new Error('The request should have failed')
    },
    (error: unknown) => error as ApiError,
  )

describe('apiRequest', () => {
  it('reads JSON from the API on this computer', async () => {
    let seen: Request | undefined
    server.use(
      http.get('*/services', ({ request }) => {
        seen = request
        return HttpResponse.json([{ id: 1, name: 'Consulta general' }])
      }),
    )

    await expect(apiRequest('/services')).resolves.toEqual([{ id: 1, name: 'Consulta general' }])
    expect(seen?.url).toBe('http://localhost:3000/services')
    expect(seen?.headers.get('accept')).toBe('application/json')
  })

  it('sends the session as a Bearer token while signed in, and nothing after', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.get('*/auth/me', ({ request }) => {
        seen.push(request.headers.get('authorization'))
        return HttpResponse.json({})
      }),
    )

    setSessionToken('header.payload.signature')
    await apiRequest('/auth/me')
    setSessionToken(null)
    await apiRequest('/auth/me')

    expect(seen).toEqual(['Bearer header.payload.signature', null])
  })

  it('says when the API no longer accepts the session, and only then', async () => {
    const rejected = jest.fn()
    setSessionRejectedHandler(rejected)
    server.use(
      http.get('*/auth/me', () =>
        HttpResponse.json({ error: 'Invalid or expired session' }, { status: 401 }),
      ),
      http.get('*/forbidden', () => HttpResponse.json({ error: 'Forbidden' }, { status: 403 })),
    )

    // A 401 without a session is a wrong password, not an ended session
    await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(rejected).not.toHaveBeenCalled()

    setSessionToken('header.payload.signature')
    await expect(apiRequest('/forbidden')).rejects.toMatchObject({ status: 403 })
    expect(rejected).not.toHaveBeenCalled()
    await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(rejected).toHaveBeenCalledTimes(1)

    setSessionRejectedHandler(null)
    await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(rejected).toHaveBeenCalledTimes(1)
  })

  it('sends the body as JSON and keeps the headers it gets', async () => {
    let seen: { body: unknown; contentType: string | null; custom: string | null } | undefined
    server.use(
      http.post('*/auth/login', async ({ request }) => {
        seen = {
          body: await request.json(),
          contentType: request.headers.get('content-type'),
          custom: request.headers.get('x-request-id'),
        }
        return HttpResponse.json({ ok: true })
      }),
    )

    await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'paciente@test.com' },
      headers: { 'X-Request-Id': 'abc' },
    })

    expect(seen).toEqual({
      body: { email: 'paciente@test.com' },
      contentType: 'application/json',
      custom: 'abc',
    })
  })

  it('hands a FormData to fetch as it is, for it to send as multipart/form-data', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch')
    server.use(http.post('*/patients/:id/attachments', () => HttpResponse.json({ ok: true })))
    const body = new FormData()
    body.append('category', 'lab_result')

    await expect(
      apiRequest('/patients/patient-1/attachments', { method: 'POST', body }),
    ).resolves.toEqual({ ok: true })

    const [, init] = fetchSpy.mock.calls[0] ?? []
    expect(init?.body).toBe(body)
    expect(new Headers(init?.headers).has('content-type')).toBe(false)
  })

  it('gives back undefined for an answer without a body', async () => {
    server.use(http.post('*/auth/logout', () => new HttpResponse(null, { status: 204 })))

    await expect(apiRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })

  it('turns an error of the API into an ApiError with its status and details', async () => {
    const details = { fieldErrors: { email: ['Invalid email'] } }
    server.use(
      http.post('*/auth/register', () =>
        HttpResponse.json({ error: 'Invalid request data', details }, { status: 400 }),
      ),
    )

    const error = await failure(apiRequest('/auth/register', { method: 'POST', body: {} }))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Invalid request data',
      details,
    })
  })

  it('describes an error that has no JSON body by its status', async () => {
    server.use(http.get('*/health', () => new HttpResponse('Bad gateway', { status: 502 })))

    const error = await failure(apiRequest('/health'))

    expect(error).toMatchObject({ status: 502, message: 'Request failed with status 502' })
    expect(error.details).toBeUndefined()
  })

  it('answers status 0 when the API cannot be reached', async () => {
    server.use(http.get('*/health', () => HttpResponse.error()))

    const error = await failure(apiRequest('/health'))

    expect(error).toMatchObject({ status: 0, message: 'The API could not be reached' })
  })
})

describe('apiDownload', () => {
  it('saves the file on the phone, with the session', async () => {
    let authorization: string | null = null
    server.use(
      http.get('*/files/1', ({ request }) => {
        authorization = request.headers.get('authorization')
        return HttpResponse.text('contenido')
      }),
    )
    setSessionToken('header.payload.signature')

    await apiDownload('/files/1', '/cache/file-1')

    expect(authorization).toBe('Bearer header.payload.signature')
    await expect(FileSystem.exists('/cache/file-1')).resolves.toBe(true)
  })

  it('turns an error of the API into an ApiError, and ends a session the API rejects', async () => {
    const rejected = jest.fn()
    setSessionRejectedHandler(rejected)
    server.use(http.get('*/files/1', () => HttpResponse.json({}, { status: 401 })))

    expect(await failure(apiDownload('/files/1', '/cache/file-1'))).toMatchObject({ status: 401 })
    expect(rejected).not.toHaveBeenCalled()

    setSessionToken('header.payload.signature')
    expect(await failure(apiDownload('/files/1', '/cache/file-1'))).toMatchObject({ status: 401 })
    expect(rejected).toHaveBeenCalledTimes(1)
    setSessionRejectedHandler(null)
  })

  it('answers status 0 when the API cannot be reached', async () => {
    server.use(http.get('*/files/1', () => HttpResponse.error()))

    expect(await failure(apiDownload('/files/1', '/cache/file-1'))).toMatchObject({ status: 0 })
  })
})
