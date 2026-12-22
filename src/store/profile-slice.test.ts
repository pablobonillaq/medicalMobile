// Copied from medical-web (src/store/profile-slice.test.ts), with Jest instead of Vitest, and
// the reading of the profile, which the app does itself
import { testProfile } from '@mocks/patients'
import { server } from '@mocks/node'
import { http, HttpResponse } from 'msw'
import type { ProfileValues } from '@/patients/profile-schema'
import {
  fetchProfile,
  saveProfile,
  saveProfileErrorCleared,
  selectProfile,
  selectSaveProfileError,
  selectSavingProfile,
} from './profile-slice'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

const values: ProfileValues = {
  firstName: 'Luz',
  lastName: 'Méndez Ruiz',
  birthDate: '1990-05-21',
  phone: '5512345678',
  contactEmail: null,
  emailRemindersOptIn: true,
  whatsappOptIn: true,
}

describe('fetchProfile', () => {
  it('reads the signed-in patient’s profile', async () => {
    const store = makeStore()

    const pending = store.dispatch(fetchProfile())
    expect(selectProfile(store.getState()).status).toBe('loading')
    await pending

    expect(selectProfile(store.getState())).toMatchObject({
      patient: testProfile,
      status: 'loaded',
    })
  })

  it('says when the API cannot give it', async () => {
    server.use(http.get('*/patients/me', () => HttpResponse.json({}, { status: 500 })))
    const store = makeStore()

    await store.dispatch(fetchProfile())

    expect(selectProfile(store.getState()).status).toBe('failed')
  })

  it('forgets it when the session ends', async () => {
    const store = makeStore()
    await store.dispatch(fetchProfile())

    store.dispatch(sessionExpired())

    expect(selectProfile(store.getState())).toMatchObject({ patient: null, status: 'idle' })
  })
})

describe('saveProfile', () => {
  it('sends the profile to the patient it belongs to and returns the saved one', async () => {
    let sent: { url: string; body: unknown } | undefined
    server.use(
      http.patch('*/patients/:id', async ({ request }) => {
        sent = { url: new URL(request.url).pathname, body: await request.json() }
        return HttpResponse.json({ patient: { ...testProfile, lastName: 'Méndez Ruiz' } })
      }),
    )
    const store = makeStore()

    const pending = store.dispatch(saveProfile({ patientId: testProfile.id, values }))
    expect(selectSavingProfile(store.getState())).toBe(true)
    const result = await pending

    expect(sent).toEqual({ url: `/patients/${testProfile.id}`, body: values })
    expect(result.payload).toMatchObject({ lastName: 'Méndez Ruiz' })
    expect(selectProfile(store.getState()).patient).toMatchObject({ lastName: 'Méndez Ruiz' })
    expect(selectSavingProfile(store.getState())).toBe(false)
    expect(selectSaveProfileError(store.getState())).toBeNull()
  })

  it.each([
    [400, 'invalidData'],
    [500, 'unknown'],
  ] as const)('explains an answer %i as %s', async (status, reason) => {
    server.use(http.patch('*/patients/:id', () => HttpResponse.json({}, { status })))
    const store = makeStore()

    await store.dispatch(saveProfile({ patientId: testProfile.id, values }))

    expect(selectSaveProfileError(store.getState())).toBe(reason)
    expect(selectSavingProfile(store.getState())).toBe(false)
  })

  it('says so when the API cannot be reached, and forgets it on request', async () => {
    server.use(http.patch('*/patients/:id', () => HttpResponse.error()))
    const store = makeStore()

    await store.dispatch(saveProfile({ patientId: testProfile.id, values }))
    expect(selectSaveProfileError(store.getState())).toBe('network')

    store.dispatch(saveProfileErrorCleared())
    expect(selectSaveProfileError(store.getState())).toBeNull()
  })

  it('forgets the last error when saving again', async () => {
    server.use(http.patch('*/patients/:id', () => HttpResponse.error()))
    const store = makeStore()
    await store.dispatch(saveProfile({ patientId: testProfile.id, values }))
    server.resetHandlers()

    await store.dispatch(saveProfile({ patientId: testProfile.id, values }))

    expect(selectSaveProfileError(store.getState())).toBeNull()
  })

  it('counts a save that ended without an answer as unknown', () => {
    const store = makeStore()

    store.dispatch(
      saveProfile.rejected(new Error('Aborted'), 'request-id', {
        patientId: testProfile.id,
        values,
      }),
    )

    expect(selectSaveProfileError(store.getState())).toBe('unknown')
  })
})
