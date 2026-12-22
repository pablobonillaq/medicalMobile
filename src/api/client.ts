import { API_URL } from '@/config/env'
import { FileSystem } from 'react-native-file-access'

// The client of medical-web (src/api/client.ts), with the same exports so its slices work here
// unchanged. The differences: the app calls the API at its own address, not through /api, and
// it sends its session as a Bearer token instead of a cookie

// The body of an error from the Express API: { error: 'Invalid request data', details: {...} }
type ApiErrorBody = {
  error?: string
  details?: unknown
}

// A request that failed. status 0 means the API could not be reached at all
export class ApiError extends Error {
  readonly status: number
  readonly details?: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

// The session token, sent as "Authorization: Bearer <token>" with every request. Set when signing
// in and at launch, from the Keychain (store/session-slice.ts); null when signed out
let sessionToken: string | null = null

export const setSessionToken = (token: string | null) => {
  sessionToken = token
}

// Called when the API answers 401 to a request that carried the session: the session is no longer
// valid (it expired, or the account was disabled). StoreProvider ends it in the store
let onSessionRejected: (() => void) | null = null

export const setSessionRejectedHandler = (handler: (() => void) | null) => {
  onSessionRejected = handler
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  // Sent as JSON; a FormData (a file upload) goes as multipart/form-data
  body?: unknown
}

// fetch for the API: sends and reads JSON, and turns every failure into an ApiError
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, ...init } = options
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  const withSession = sessionToken !== null
  if (withSession) headers.set('Authorization', `Bearer ${sessionToken}`)
  // fetch sets the multipart Content-Type itself, with the boundary between the parts
  const form = body instanceof FormData
  if (body !== undefined && !form) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      body: body === undefined || form ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'The API could not be reached')
  }

  // 204 No Content, or a body that is not JSON (an HTML error page from a proxy)
  const data: unknown = await response.json().catch(() => undefined)

  if (response.status === 401 && withSession) onSessionRejected?.()

  if (!response.ok) {
    const { error, details } = (data ?? {}) as ApiErrorBody
    throw new ApiError(
      response.status,
      error ?? `Request failed with status ${response.status}`,
      details,
    )
  }

  return data as T
}

// Saves a file of the API on the phone (filePath), with the session as apiRequest sends it. A file
// is not JSON: react-native-file-access writes it to disk as it arrives. Failures are ApiErrors
export async function apiDownload(path: string, filePath: string): Promise<void> {
  const withSession = sessionToken !== null
  let response: { ok: boolean; status: number }
  try {
    response = await FileSystem.fetch(`${API_URL}${path}`, {
      path: filePath,
      headers: withSession ? { Authorization: `Bearer ${sessionToken}` } : {},
    })
  } catch {
    throw new ApiError(0, 'The API could not be reached')
  }

  if (response.status === 401 && withSession) onSessionRejected?.()
  if (!response.ok) {
    throw new ApiError(response.status, `Download failed with status ${response.status}`)
  }
}
