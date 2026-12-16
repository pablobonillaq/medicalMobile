import { createAsyncStorage } from '@react-native-async-storage/async-storage'
import { server } from '@mocks/node'

// The fake API answers every request. A request with no handler fails the test, so no test
// reaches a real server by accident (as in medical-web)
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

// Each test starts with the default answers of the fake API, and nothing saved on the phone. The
// mock gives the same storage for the same name, so this one is the app's (src/preferences)
afterEach(async () => {
  server.resetHandlers()
  await createAsyncStorage('preferences').clear()
})

afterAll(() => {
  server.close()
})
