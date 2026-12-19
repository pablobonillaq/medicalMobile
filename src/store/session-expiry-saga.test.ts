import { delay } from 'redux-saga/effects'
import { expectSaga } from 'redux-saga-test-plan'
import * as matchers from 'redux-saga-test-plan/matchers'
import { dynamic, type StaticProvider } from 'redux-saga-test-plan/providers'
import { setSessionToken } from '@/api/client'
import { deleteSession } from '@/auth/session-storage'
import {
  forgetExpiredSession,
  MAX_WAIT_MS,
  now,
  sessionExpirySaga,
  WARNING_BEFORE_MS,
  watchSession,
} from './session-expiry-saga'
import { expiryWarned, restoreSession, sessionExpired, signIn, signOut } from './session-slice'

// delay(ms) is a call to an internal function of redux-saga: this is that function
const delayFn = delay(0).payload.fn

const START = Date.parse('2026-12-18T10:00:00.000Z')
const expiresAt = '2026-12-18T11:00:00.000Z'
const session = {
  user: { id: 'user-1', email: 'ana@test.com', role: 'patient' as const },
  expiresAt,
}
const credentials = { email: 'ana@test.com', password: 'test-password' }

const MINUTE = 60_000

// A clock that moves forward by each wait the saga makes, so no real time passes. extra: time
// that passes during a wait without the wait knowing (the app in the background)
const fakeClock = (
  waits: number[],
  { extra = () => 0 }: { extra?: () => number } = {},
): StaticProvider[] => {
  let time = START
  return [
    [matchers.call.fn(now), dynamic(() => time)],
    [
      matchers.call.fn(delayFn),
      dynamic(({ args: [ms] }: { args: [number] }) => {
        waits.push(ms)
        time += ms + extra()
        return undefined
      }),
    ],
  ]
}

describe('now', () => {
  it("is the phone's clock", () => {
    expect(Math.abs(now() - Date.now())).toBeLessThan(1000)
  })
})

describe('watchSession', () => {
  it('warns 5 minutes before the session ends, and then ends it, waiting a minute at a time', async () => {
    const waits: number[] = []

    await expectSaga(watchSession, expiresAt)
      .provide(fakeClock(waits))
      .put(expiryWarned())
      .put(sessionExpired())
      .run()

    expect(WARNING_BEFORE_MS).toBe(5 * MINUTE)
    expect(MAX_WAIT_MS).toBe(MINUTE)
    expect(waits).toEqual(Array(60).fill(MINUTE))
  })

  it('waits only what is left of the last minute', async () => {
    const waits: number[] = []

    await expectSaga(watchSession, '2026-12-18T10:05:30.000Z')
      .provide(fakeClock(waits))
      .put(expiryWarned())
      .put(sessionExpired())
      .run()

    expect(waits).toEqual([30_000, MINUTE, MINUTE, MINUTE, MINUTE, MINUTE])
  })

  it('warns and ends at once when the time already passed', async () => {
    const waits: number[] = []

    await expectSaga(watchSession, '2026-12-18T09:00:00.000Z')
      .provide(fakeClock(waits))
      .put(expiryWarned())
      .put(sessionExpired())
      .run()

    expect(waits).toEqual([])
  })

  it('catches up with the clock after the app was in the background', async () => {
    const waits: number[] = []
    // During the first wait, 50 minutes went by with the app's timers stopped
    let first = true
    const extra = () => {
      const ms = first ? 50 * MINUTE : 0
      first = false
      return ms
    }

    await expectSaga(watchSession, expiresAt)
      .provide(fakeClock(waits, { extra }))
      .put(expiryWarned())
      .put(sessionExpired())
      .run()

    // 1 + 50 minutes passed after the first wait: 4 more to the warning, 5 to the end
    expect(waits).toHaveLength(10)
  })
})

describe('forgetExpiredSession', () => {
  it('takes the token out of the requests and off the phone', async () => {
    await expectSaga(forgetExpiredSession)
      .provide([[matchers.call.fn(deleteSession), undefined]])
      .call(setSessionToken, null)
      .call(deleteSession)
      .run()
  })
})

describe('sessionExpirySaga', () => {
  const runSaga = () =>
    expectSaga(sessionExpirySaga).provide([
      [matchers.call.fn(deleteSession), undefined],
      ...fakeClock([]),
    ])

  it('starts the countdown when the session starts, from signing in or at launch', async () => {
    await runSaga()
      .dispatch(signIn.fulfilled(session, 'request-1', credentials))
      .put(expiryWarned())
      .silentRun(50)

    await runSaga()
      .dispatch(restoreSession.fulfilled(session, 'request-2'))
      .put(expiryWarned())
      .silentRun(50)
  })

  it('has nothing to count without a session', async () => {
    await runSaga()
      .dispatch(restoreSession.fulfilled(null, 'request-1'))
      .not.put(expiryWarned())
      .silentRun(50)
  })

  it('stops counting when the person signs out', async () => {
    // Each wait takes a real millisecond, so the sign-out comes long before the warning
    let time = START
    await expectSaga(sessionExpirySaga)
      .provide([
        [matchers.call.fn(now), dynamic(() => time)],
        [
          matchers.call.fn(delayFn),
          dynamic(({ args: [ms] }: { args: [number] }) => {
            time += ms
            return new Promise((resolve) => setTimeout(resolve, 1))
          }),
        ],
      ])
      .dispatch(signIn.fulfilled(session, 'request-1', credentials))
      .delay(10)
      .dispatch(signOut.fulfilled(undefined, 'request-2'))
      .not.put(expiryWarned())
      .silentRun(200)
  })

  it('forgets the token of a session that expired', async () => {
    await runSaga().dispatch(sessionExpired()).call(setSessionToken, null).silentRun(50)
  })
})
