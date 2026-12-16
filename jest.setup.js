/* eslint-env jest */
// Outside a phone there are no safe area insets to measure: the library's mock gives fixed ones,
// so SafeAreaProvider renders its children
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
)

// AsyncStorage keeps its data in memory, emptied after every test (jest.setup-after-env.ts)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)
