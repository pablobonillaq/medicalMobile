import { AppState } from 'react-native'
import { eventChannel, type EventChannel, type SagaIterator } from 'redux-saga'
import { call, delay, put, take } from 'redux-saga/effects'
import { fetchApiStatus, statusChecked, type CheckedApiStatus } from './api-status-slice'

// The saga of medical-web (src/store/api-health-saga.ts), with the app in the background in
// place of a hidden browser tab

export const CHECK_INTERVAL_MS = 60_000
export const FIRST_RETRY_MS = 15_000
export const MAX_RETRY_MS = 5 * 60_000

// Every minute while the API answers. After a failure, sooner, and then twice as long after
// each new failure (15 s, 30 s, 1 min…) up to 5 minutes, so a down API is not flooded
export const nextCheckDelay = (failures: number) =>
  failures === 0 ? CHECK_INTERVAL_MS : Math.min(FIRST_RETRY_MS * 2 ** (failures - 1), MAX_RETRY_MS)

// Not on the screen: another app is in front, or the phone is locked
export const isAppInBackground = () => AppState.currentState !== 'active'

// The changes of the app's state as a channel the saga can wait on: true when the app comes to
// the front. Closing the channel removes the listener
export const createAppStateChannel = (): EventChannel<boolean> =>
  eventChannel((emit) => {
    const subscription = AppState.addEventListener('change', (state) => emit(state === 'active'))
    return () => subscription.remove()
  })

// Watches the API while the app is open: a long-running flow, so a saga. StoreProvider starts it
export function* apiHealthSaga(): SagaIterator {
  const appState: EventChannel<boolean> = yield call(createAppStateChannel)
  try {
    let failures = 0
    while (true) {
      const status: CheckedApiStatus = yield call(fetchApiStatus)
      yield put(statusChecked(status))
      failures = status === 'online' ? 0 : failures + 1

      yield delay(nextCheckDelay(failures))
      // No checks while the app is in the background, which also saves battery and data: wait
      // until it is in front again, then check at once
      while (yield call(isAppInBackground)) yield take(appState)
    }
  } finally {
    // The saga is cancelled when the app closes
    appState.close()
  }
}
