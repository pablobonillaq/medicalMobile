module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  setupFilesAfterEnv: ['./jest.setup-after-env.ts'],
  // Every test starts with the calls of every mock forgotten (React Native's own mocks too)
  clearMocks: true,
  // As the preset, and also .mjs: some packages MSW uses are published only as ES modules
  transform: {
    '^.+\\.(js|mjs|ts|tsx)$': 'babel-jest',
    '^.+\\.(bmp|gif|jpg|jpeg|mp4|png|psd|svg|webp)$':
      require.resolve('@react-native/jest-preset/jest/assetFileTransformer.js'),
  },
  // node_modules is not compiled, except React Native, its libraries and packages published as ES
  // modules: React Native's "react-native" export condition picks those builds (Redux, Immer)
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-[^/]+|@react-navigation|@react-native-async-storage|until-async|immer|@reduxjs|reselect|redux|redux-thunk|react-redux|redux-saga|@redux-saga)/)(?!.*\\.mjs$)',
  ],
  // msw/node is for Node.js only, so its package hides it from React Native: the tests, which run
  // in Node.js, load it by its path
  moduleNameMapper: { '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js' },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.stories.tsx',
    '!src/test/**',
  ],
  coverageThreshold: {
    global: { branches: 100, functions: 100, lines: 100, statements: 100 },
  },
}
