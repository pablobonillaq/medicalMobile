import * as Keychain from 'react-native-keychain'
import { deleteSession, readSession, saveSession, type StoredSession } from './session-storage'

const session: StoredSession = {
  token: 'header.payload.signature',
  expiresAt: '2026-12-16T22:00:00.000Z',
  user: { id: 'user-1', email: 'ana@test.com', role: 'patient' },
}

describe('session storage', () => {
  it('keeps the session in the Keychain, only on this phone and while it is unlocked', async () => {
    await saveSession(session)

    expect(Keychain.setGenericPassword).toHaveBeenCalledWith(
      'session',
      JSON.stringify(session),
      expect.objectContaining({
        service: 'medical.session',
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    )
    expect(await readSession()).toEqual(session)
  })

  it('finds nothing before signing in and after deleting it', async () => {
    expect(await readSession()).toBeNull()

    await saveSession(session)
    await deleteSession()

    expect(await readSession()).toBeNull()
  })

  it('ignores a value that is not a session', async () => {
    await Keychain.setGenericPassword('session', '{"token":""}', { service: 'medical.session' })
    expect(await readSession()).toBeNull()

    await Keychain.setGenericPassword('session', 'not json', { service: 'medical.session' })
    expect(await readSession()).toBeNull()
  })

  it('does not fail when the Keychain cannot be used', async () => {
    jest.mocked(Keychain.getGenericPassword).mockRejectedValueOnce(new Error('Locked'))
    jest.mocked(Keychain.resetGenericPassword).mockRejectedValueOnce(new Error('Locked'))

    expect(await readSession()).toBeNull()
    await expect(deleteSession()).resolves.toBeUndefined()
  })
})
