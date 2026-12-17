import * as Keychain from 'react-native-keychain'
import { z } from 'zod'
import type { Session } from './types'

// The session of the API and the token that opens it: what the app keeps to stay signed in
export type StoredSession = Session & { token: string }

const storedSessionSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime({ offset: true }),
  user: z.object({
    id: z.string(),
    email: z.string(),
    role: z.enum(['admin', 'doctor', 'employee', 'patient']),
  }),
})

// The Keychain on iOS, and on Android a value encrypted with a key of the Keystore. Only readable
// while the phone is unlocked, and never copied to a backup or to another phone
const options = {
  service: 'medical.session',
  accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
}

export async function saveSession(session: StoredSession) {
  await Keychain.setGenericPassword('session', JSON.stringify(session), options)
}

// The saved session, or null when there is none or it cannot be read (then the person signs in
// again: nothing else depends on it)
export async function readSession(): Promise<StoredSession | null> {
  try {
    const credentials = await Keychain.getGenericPassword({ service: options.service })
    if (!credentials) return null
    const parsed = storedSessionSchema.safeParse(JSON.parse(credentials.password))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function deleteSession() {
  try {
    await Keychain.resetGenericPassword({ service: options.service })
  } catch {}
}
