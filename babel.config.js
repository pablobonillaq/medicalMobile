module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // "@/config/env" is "src/config/env", and "@mocks/node" is "mocks/node", as in medical-web
    // (see paths in tsconfig.json)
    ['module-resolver', { root: ['./'], alias: { '@': './src', '@mocks': './mocks' } }],
  ],
}
