module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // "export * as core from ...", as zod 4 is published: Metro's preset does not compile it yet
    '@babel/plugin-transform-export-namespace-from',
    // "@/config/env" is "src/config/env", and "@mocks/node" is "mocks/node", as in medical-web
    // (see paths in tsconfig.json)
    ['module-resolver', { root: ['./'], alias: { '@': './src', '@mocks': './mocks' } }],
  ],
}
