import type { SagaIterator } from 'redux-saga'
import { all, call, delay, put, takeEvery, takeLatest } from 'redux-saga/effects'
import { setSessionToken } from '@/api/client'
import { deleteSession } from '@/auth/session-storage'
import { expiryWarned, restoreSession, sessionExpired, signIn, signOut } from './session-slice'

// Adapted from medical-web (src/store/session-expiry-saga.ts), with the app's timers stopping in
// the background in mind and the token kept by the app

// The warning comes this long before the session ends: time to finish and sign in again (WCAG
// 2.2.1 asks to warn before a time limit; at least 20 seconds)
export const WARNING_BEFORE_MS = 5 * 60_000

export const now = () => Date.now()

// The longest single wait. The phone stops the app's timers in the background, so one long wait
// could end far too late: short ones, each worked out again from the clock, end at most this late
export const MAX_WAIT_MS = 60_000

// Waits until that time (in ms since 1970)
export function* waitUntil(time: number): SagaIterator {
  while (true) {
    const left: number = time - (yield call(now))
    if (left <= 0) return
    yield delay(Math.min(left, MAX_WAIT_MS))
  }
}

// Counts down to the end of one session: the warning first, then the end
export function* watchSession(expiresAt: string): SagaIterator {
  const endsAt = Date.parse(expiresAt)
  yield call(waitUntil, endsAt - WARNING_BEFORE_MS)
  yield put(expiryWarned())
  yield call(waitUntil, endsAt)
  yield put(sessionExpired())
}

// An expired session leaves nothing behind: no token in the requests, nor on the phone. Whoever
// ended it: the countdown, or the API answering 401 (see setSessionRejectedHandler)
export function* forgetExpiredSession(): SagaIterator {
  yield call(setSessionToken, null)
  yield call(deleteSession)
}

type SessionAction = { type: string; payload?: { expiresAt: string } | null }

// A long-running flow, so a saga. takeLatest cancels the countdown of the previous session when a
// new one starts, or when the session ends
export function* sessionExpirySaga(): SagaIterator {
  yield all([
    takeLatest(
      [
        signIn.fulfilled.type,
        restoreSession.fulfilled.type,
        signOut.fulfilled.type,
        sessionExpired.type,
      ],
      function* onSessionChange({ type, payload }: SessionAction) {
        const started = type === signIn.fulfilled.type || type === restoreSession.fulfilled.type
        if (started && payload) yield call(watchSession, payload.expiresAt)
      },
    ),
    takeEvery(sessionExpired.type, forgetExpiredSession),
  ])
}
