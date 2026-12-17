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
