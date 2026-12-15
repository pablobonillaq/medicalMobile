import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { ApiStatus } from './api-status'

// The status comes from the store: each story gives its own (see the decorator in preview.tsx)
const meta = {
  title: 'App/ApiStatus',
  component: ApiStatus,
} satisfies Meta<typeof ApiStatus>

export default meta
type Story = StoryObj<typeof meta>

export const Checking: Story = {}

export const Online: Story = {
  parameters: { state: { apiStatus: { status: 'online', checking: false } } },
}

// With the button to try again
export const Offline: Story = {
  parameters: { state: { apiStatus: { status: 'offline', checking: false } } },
}
