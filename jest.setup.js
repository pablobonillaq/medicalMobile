/* eslint-env jest */
// Outside a phone there are no safe area insets to measure: the library's mock gives fixed ones,
// so SafeAreaProvider renders its children
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
)

// The Keychain (iOS) and the Keystore (Android) only exist on a phone: one in memory, with the
// same functions, emptied after every test (jest.setup-after-env.ts)
jest.mock('react-native-keychain', () => {
  const items = new Map()
  return {
    ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly' },
    STORAGE_TYPE: { AES_GCM_NO_AUTH: 'KeystoreAESGCM_NoAuth' },
    setGenericPassword: jest.fn(async (username, password, { service } = {}) => {
      items.set(service, { username, password, service, storage: 'keychain' })
      return { service, storage: 'keychain' }
    }),
    getGenericPassword: jest.fn(async ({ service } = {}) => items.get(service) ?? false),
    resetGenericPassword: jest.fn(async ({ service } = {}) => items.delete(service)),
    __reset: () => items.clear(),
  }
})

// AsyncStorage keeps its data in memory, emptied after every test (jest.setup-after-env.ts)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)

// Files the app saves on the phone, kept in memory and emptied after every test
// (jest.setup-after-env.ts). fetch goes through the global fetch, so MSW answers it as it answers
// the API's other requests
jest.mock('react-native-file-access', () => {
  const files = new Map()
  return {
    Dirs: { CacheDir: '/cache' },
    FileSystem: {
      fetch: jest.fn(async (resource, { headers, path }) => {
        const response = await fetch(resource, { headers })
        files.set(path, await response.text())
        return { ok: response.ok, status: response.status }
      }),
      exists: jest.fn(async (path) => files.has(path)),
      ls: jest.fn(async (folder) =>
        [...files.keys()]
          .filter((path) => path.startsWith(`${folder}/`))
          .map((path) => path.slice(folder.length + 1)),
      ),
      unlink: jest.fn(async (path) => {
        files.delete(path)
      }),
    },
    __files: files,
  }
})

// The phone's viewers, which open a file outside the app
jest.mock('@react-native-documents/viewer', () => ({
  viewDocument: jest.fn(async () => null),
  errorCodes: {
    UNABLE_TO_OPEN_FILE_TYPE: 'UNABLE_TO_OPEN_FILE_TYPE',
    NULL_PRESENTER: 'NULL_PRESENTER',
  },
  isErrorWithCode: (error) => typeof error === 'object' && error !== null && 'code' in error,
}))

// The phone's file picker and camera: each test says what the patient picks
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  types: { pdf: 'application/pdf', images: 'image/*' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error) => typeof error === 'object' && error !== null && 'code' in error,
}))
jest.mock('react-native-image-picker', () => ({ launchCamera: jest.fn() }))
