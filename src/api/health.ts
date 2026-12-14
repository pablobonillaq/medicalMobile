import { API_URL } from '@/config/env'

export type ApiStatus = 'up' | 'down'

// The API can take this long before the app gives up on it
const TIMEOUT_MS = 5_000

// Whether the API answers and its database is up (GET /health answers 503 when it is not).
// Never throws: no answer, or a slow one, is "down"
export async function getApiStatus(): Promise<ApiStatus> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${API_URL}/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    return response.ok ? 'up' : 'down'
  } catch {
    return 'down'
  } finally {
    clearTimeout(timer)
  }
}
