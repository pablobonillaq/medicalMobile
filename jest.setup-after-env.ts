import { createAsyncStorage } from '@react-native-async-storage/async-storage'
import * as FileAccess from 'react-native-file-access'
import * as Keychain from 'react-native-keychain'
import { server } from '@mocks/node'
import { setSessionToken } from '@/api/client'

// The fake API answers every request. A request with no handler fails the test, so no test
// reaches a real server by accident (as in medical-web)
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

// Each test starts with the default answers of the fake API, and nothing saved on the phone. The
// AsyncStorage mock gives the same storage for the same name, so this one is the app's
// (src/preferences); the Keychain and file mocks are the ones of jest.setup.js. No test starts
// signed in
afterEach(async () => {
  server.resetHandlers()
  await createAsyncStorage('preferences').clear()
  ;(Keychain as unknown as { __reset: () => void }).__reset()
  ;(FileAccess as unknown as { __files: Map<string, string> }).__files.clear()
  setSessionToken(null)
})

afterAll(() => {
  server.close()
})
