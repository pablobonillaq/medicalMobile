import { AppState, type AppStateStatus } from 'react-native'
import { channel } from 'redux-saga'
import { delay } from 'redux-saga/effects'
import { expectSaga } from 'redux-saga-test-plan'
import * as matchers from 'redux-saga-test-plan/matchers'
import { dynamic } from 'redux-saga-test-plan/providers'
import {
  apiHealthSaga,
  createAppStateChannel,
  isAppInBackground,
  nextCheckDelay,
} from './api-health-saga'
import { fetchApiStatus, statusChecked, type CheckedApiStatus } from './api-status-slice'

// delay(ms) is a call to an internal function of redux-saga: this is that function
const delayFn = delay(0).payload.fn

// Gives back the values in order, and then the last one again and again
const inOrder = <T>(...values: T[]) => {
  let index = 0
  return dynamic(() => values[Math.min(index++, values.length - 1)])
}

// Records how long the saga waits. The first waits end at once; the next one never ends,
// which stops the loop
const waits = (record: number[], endAtOnce: number) =>
  dynamic(({ args: [ms] }: { args: [number] }) => {
    record.push(ms)
    return record.length <= endAtOnce ? undefined : new Promise(() => {})
  })

// The saga with the API and the app's state faked: no network, no real timers
const runSaga = ({
  statuses,
  delays,
  endAtOnce,
  background = [false],
  appState = channel<boolean>(),
}: {
  statuses: CheckedApiStatus[]
  delays: number[]
  endAtOnce: number
  background?: boolean[]
  appState?: ReturnType<typeof channel<boolean>>
}) =>
  expectSaga(apiHealthSaga).provide([
    [matchers.call.fn(createAppStateChannel), appState],
    [matchers.call.fn(fetchApiStatus), inOrder(...statuses)],
    [matchers.call.fn(delayFn), waits(delays, endAtOnce)],
    [matchers.call.fn(isAppInBackground), inOrder(...background)],
  ])

describe('nextCheckDelay', () => {
  it('is a minute while the API answers', () => {
    expect(nextCheckDelay(0)).toBe(60_000)
  })

  it('doubles after each failure, from 15 seconds up to 5 minutes', () => {
    expect([1, 2, 3, 4, 5, 6, 20].map(nextCheckDelay)).toEqual([
      15_000, 30_000, 60_000, 120_000, 240_000, 300_000, 300_000,
    ])
  })
})

describe('apiHealthSaga', () => {
  it('checks at once, records the status and checks again a minute later', async () => {
    const delays: number[] = []

    await runSaga({ statuses: ['online'], delays, endAtOnce: 0 })
      .put(statusChecked('online'))
      .silentRun(50)

    expect(delays).toEqual([60_000])
  })

  it('waits longer after each failure', async () => {
    const delays: number[] = []

    await runSaga({ statuses: ['offline'], delays, endAtOnce: 3 })
      .put(statusChecked('offline'))
      .silentRun(50)

    expect(delays).toEqual([15_000, 30_000, 60_000, 120_000])
  })

  it('goes back to once a minute when the API answers again', async () => {
    const delays: number[] = []

    await runSaga({ statuses: ['offline', 'online'], delays, endAtOnce: 1 })
      .put(statusChecked('offline'))
      .put(statusChecked('online'))
      .silentRun(50)

    expect(delays).toEqual([15_000, 60_000])
  })

  it('waits while the app is in the background and checks as soon as it is in front', async () => {
    const delays: number[] = []
    const appState = channel<boolean>()
    setTimeout(() => appState.put(true), 20)

    await runSaga({
      statuses: ['online'],
      delays,
      endAtOnce: 1,
      background: [true, false],
      appState,
    })
      .take(appState)
      .silentRun(80)

    // The second check, and the wait after it, came after the app was in front again
    expect(delays).toEqual([60_000, 60_000])
  })

  it('closes the channel of the app state when it is cancelled', async () => {
    const appState = channel<boolean>()
    const close = jest.spyOn(appState, 'close')

    await runSaga({ statuses: ['online'], delays: [], endAtOnce: 0, appState }).silentRun(20)

    expect(close).toHaveBeenCalled()
  })
})

describe('the app state', () => {
  it('says whether the app is in the background', () => {
    // In Jest, React Native's AppState is a mock without a real state: the test sets it
    const mock = AppState as { currentState: unknown }
    const original = mock.currentState

    mock.currentState = 'background'
    expect(isAppInBackground()).toBe(true)
    mock.currentState = 'active'
    expect(isAppInBackground()).toBe(false)
    mock.currentState = original
  })

  it('is a channel that tells when the app comes to the front, until it is closed', () => {
    let listener: (state: AppStateStatus) => void = () => {}
    const remove = jest.fn()
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler
      return { remove }
    })
    const appState = createAppStateChannel()
    const seen: boolean[] = []

    appState.take((active) => seen.push(active as boolean))
    listener('background')
    appState.take((active) => seen.push(active as boolean))
    listener('active')
    appState.close()

    expect(seen).toEqual([false, true])
    expect(remove).toHaveBeenCalled()
  })
})
