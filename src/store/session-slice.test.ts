import { server } from '@mocks/node'
import { testPatient } from '@mocks/handlers'
import { http, HttpResponse } from 'msw'
import { ApiError, apiRequest } from '@/api/client'
import { readSession, saveSession } from '@/auth/session-storage'
import type { RegisterValues } from '@/auth/register-schema'
import { makeStore } from './store'
import {
  restoreSession,
  selectRestoringSession,
  selectSessionUser,
  selectSignInError,
  selectSigningIn,
  selectSigningUp,
  selectSignUpError,
  signIn,
  signInErrorFor,
  signOut,
  signUp,
  signUpErrorFor,
  expiryWarned,
  isAppRole,
  selectExpiresAt,
  selectExpiryStatus,
  sessionExpired,
  warningDismissed,
} from './session-slice'

const credentials = { email: testPatient.user.email, password: testPatient.password }
const inAnHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString()
const saved = (expiresAt = inAnHour()) => ({
  token: testPatient.token,
  expiresAt,
  user: testPatient.user,
})

// The API answers this status to the request, with an error body like the Express API's
const answer = (method: 'get' | 'post', path: string, status: number) =>
  server.use(http[method](path, () => HttpResponse.json({ error: 'Failed' }, { status })))

const registration: RegisterValues = {
  firstName: 'Luz',
  lastName: 'Méndez',
  birthDate: '1990-05-21',
  phone: '5512345678',
  email: 'luz@test.com',
  password: testPatient.password,
  emailRemindersOptIn: true,
  whatsappOptIn: false,
}

describe('session slice', () => {
  describe('signIn', () => {
    it('keeps the token in the Keychain and the API client, and who signed in in the store', async () => {
      const store = makeStore()

      const pending = store.dispatch(signIn(credentials))
      expect(selectSigningIn(store.getState())).toBe(true)
      await pending

      expect(selectSessionUser(store.getState())).toEqual(testPatient.user)
      expect(selectSigningIn(store.getState())).toBe(false)
      expect(JSON.stringify(store.getState())).not.toContain(testPatient.token)
      expect(await readSession()).toMatchObject({
        token: testPatient.token,
        user: testPatient.user,
      })
      // The next requests carry the session
      await expect(apiRequest('/auth/me')).resolves.toMatchObject({ user: testPatient.user })
    })

    it.each([
      [401, 'invalidCredentials'],
      [403, 'disabled'],
      [429, 'tooManyAttempts'],
      [500, 'unknown'],
    ] as const)('explains a %i answer as %s', async (status, error) => {
      answer('post', '*/auth/token', status)
      const store = makeStore()

      await store.dispatch(signIn(credentials))

      expect(selectSignInError(store.getState())).toBe(error)
      expect(selectSessionUser(store.getState())).toBeNull()
      expect(await readSession()).toBeNull()
    })

    it.each(['employee', 'admin'] as const)(
      'keeps no session of a %s account: the app is for patients and doctors',
      async (role) => {
        server.use(
          http.post('*/auth/token', () =>
            HttpResponse.json({
              user: { id: 'user-9', email: 'recepcion@test.com', role },
              token: 'staff.session.token',
              expiresAt: inAnHour(),
            }),
          ),
        )
        const store = makeStore()

        await store.dispatch(signIn(credentials))

        expect(selectSignInError(store.getState())).toBe('webOnly')
        expect(selectSessionUser(store.getState())).toBeNull()
        expect(await readSession()).toBeNull()
        await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
      },
    )

    it('lets patients and doctors in', () => {
      expect(
        ['patient', 'doctor', 'employee', 'admin'].map((role) => isAppRole(role as never)),
      ).toEqual([true, true, false, false])
    })

    it('explains that the service could not be reached', async () => {
      server.use(http.post('*/auth/token', () => HttpResponse.error()))
      const store = makeStore()

      await store.dispatch(signIn(credentials))

      expect(selectSignInError(store.getState())).toBe('network')
    })

    it('forgets the last error when trying again', async () => {
      answer('post', '*/auth/token', 401)
      const store = makeStore()
      await store.dispatch(signIn(credentials))

      server.resetHandlers()
      await store.dispatch(signIn(credentials))

      expect(selectSignInError(store.getState())).toBeNull()
    })

    it('gives "unknown" for anything else', () => {
      expect(signInErrorFor(new Error('Boom'))).toBe('unknown')
      const store = makeStore()
      store.dispatch(signIn.rejected(null, 'request-1', credentials))
      expect(selectSignInError(store.getState())).toBe('unknown')
    })
  })

  describe('signUp', () => {
    it('creates the account and signs in with it', async () => {
      server.use(
        http.post('*/auth/token', () =>
          HttpResponse.json({
            user: { id: 'user-2', email: registration.email, role: 'patient' },
            token: 'another.session.token',
            expiresAt: inAnHour(),
          }),
        ),
      )
      const store = makeStore()

      const pending = store.dispatch(signUp(registration))
      expect(selectSigningUp(store.getState())).toBe(true)
      const result = await pending

      expect(result.payload).toBe('signedIn')
      expect(selectSigningUp(store.getState())).toBe(false)
      expect(selectSessionUser(store.getState())).toMatchObject({ email: registration.email })
    })

    it('says when the account was created but signing in failed', async () => {
      answer('post', '*/auth/token', 500)
      const store = makeStore()

      const result = await store.dispatch(signUp(registration))

      expect(result.payload).toBe('created')
      expect(selectSessionUser(store.getState())).toBeNull()
    })

    it.each([
      [409, 'emailTaken'],
      [400, 'invalidData'],
      [429, 'tooManyAttempts'],
      [500, 'unknown'],
    ] as const)('explains a %i answer as %s', async (status, error) => {
      answer('post', '*/auth/register', status)
      const store = makeStore()

      await store.dispatch(signUp(registration))

      expect(selectSignUpError(store.getState())).toBe(error)
    })

    it('explains that the service could not be reached, and "unknown" for anything else', () => {
      expect(signUpErrorFor(new ApiError(0, 'The API could not be reached'))).toBe('network')
      expect(signUpErrorFor(new Error('Boom'))).toBe('unknown')
      const store = makeStore()
      store.dispatch(signUp.rejected(null, 'request-1', registration))
      expect(selectSignUpError(store.getState())).toBe('unknown')
    })
  })

  describe('restoreSession', () => {
    it('starts signed out when nothing was saved', async () => {
      const store = makeStore()
      expect(selectRestoringSession(store.getState())).toBe(true)

      await store.dispatch(restoreSession())

      expect(selectRestoringSession(store.getState())).toBe(false)
      expect(selectSessionUser(store.getState())).toBeNull()
    })

    it('goes on with the saved session while the API accepts it', async () => {
      await saveSession(saved())
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toEqual(testPatient.user)
    })

    it('keeps the account as the API has it now', async () => {
      await saveSession({ ...saved(), user: { ...testPatient.user, email: 'old@test.com' } })
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toEqual(testPatient.user)
      expect((await readSession())?.user).toEqual(testPatient.user)
    })

    it('deletes a session that already expired, without asking the API', async () => {
      await saveSession(saved(new Date(Date.now() - 1000).toISOString()))
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toBeNull()
      expect(await readSession()).toBeNull()
    })

    it('ends the session when the API no longer accepts it', async () => {
      await saveSession(saved())
      answer('get', '*/auth/me', 401)
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toBeNull()
      expect(await readSession()).toBeNull()
      await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    })

    it('ends a session whose account is no longer for the app', async () => {
      await saveSession(saved())
      server.use(
        http.get('*/auth/me', () =>
          HttpResponse.json({ user: { ...testPatient.user, role: 'employee' } }),
        ),
      )
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toBeNull()
      expect(await readSession()).toBeNull()
    })

    it('keeps the saved session without a network, for the next request to check', async () => {
      await saveSession(saved())
      server.use(http.get('*/auth/me', () => HttpResponse.error()))
      const store = makeStore()

      await store.dispatch(restoreSession())

      expect(selectSessionUser(store.getState())).toEqual(testPatient.user)
      expect(await readSession()).not.toBeNull()
    })
  })

  describe('signOut', () => {
    it('deletes the token from the phone and from the requests', async () => {
      const store = makeStore()
      await store.dispatch(signIn(credentials))

      await store.dispatch(signOut())

      expect(selectSessionUser(store.getState())).toBeNull()
      expect(await readSession()).toBeNull()
      await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    })
  })

  describe('expiry', () => {
    it('warns, lets the person close the warning, and ends the session', async () => {
      const store = makeStore()
      await store.dispatch(signIn(credentials))
      expect(selectExpiryStatus(store.getState())).toBe('none')
      expect(selectExpiresAt(store.getState())).not.toBeNull()

      store.dispatch(expiryWarned())
      expect(selectExpiryStatus(store.getState())).toBe('warning')
      store.dispatch(warningDismissed())
      expect(selectExpiryStatus(store.getState())).toBe('dismissed')

      store.dispatch(sessionExpired())
      expect(selectExpiryStatus(store.getState())).toBe('expired')
      expect(selectSessionUser(store.getState())).toBeNull()
      expect(selectExpiresAt(store.getState())).toBeNull()
    })

    it('does not hide that the session ended when the warning is closed late', () => {
      const store = makeStore()
      store.dispatch(sessionExpired())

      store.dispatch(warningDismissed())

      expect(selectExpiryStatus(store.getState())).toBe('expired')
    })

    it('starts over when the person signs in again, or signs out', async () => {
      const store = makeStore()
      store.dispatch(sessionExpired())
      await store.dispatch(signIn(credentials))
      expect(selectExpiryStatus(store.getState())).toBe('none')

      store.dispatch(expiryWarned())
      await store.dispatch(signOut())
      expect(selectExpiryStatus(store.getState())).toBe('none')
    })
  })
})
