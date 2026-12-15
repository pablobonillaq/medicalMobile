import type { StorybookConfig } from '@storybook/react-native-web-vite'

// The components of the app in the browser, through React Native for Web, as Medical Web's
// Storybook: the same docs and accessibility checks, and a site anyone can open
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/react-native-web-vite',
}

export default config
