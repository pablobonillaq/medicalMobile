import { getApiStatus } from './health'

const fetchMock = jest.fn()

beforeEach(() => {
  fetchMock.mockReset()
  globalThis.fetch = fetchMock
})

afterEach(() => {
  jest.useRealTimers()
})

describe('getApiStatus', () => {
  it('asks the API on this computer for its health', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }))

    await expect(getApiStatus()).resolves.toBe('up')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/health',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('is down when the database is (503) or there is no answer', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 503 }))
    await expect(getApiStatus()).resolves.toBe('down')

    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))
    await expect(getApiStatus()).resolves.toBe('down')
  })

  it('gives up after 5 seconds', async () => {
    jest.useFakeTimers()
    fetchMock.mockImplementation(
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('Aborted')))
        }),
    )

    const status = getApiStatus()
    jest.advanceTimersByTime(5_000)

    await expect(status).resolves.toBe('down')
  })
})
