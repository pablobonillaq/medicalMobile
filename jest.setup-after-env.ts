import { server } from '@mocks/node'

// The fake API answers every request. A request with no handler fails the test, so no test
// reaches a real server by accident (as in medical-web)
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

// Each test starts with the default answers of the fake API
afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})
