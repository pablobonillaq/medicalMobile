import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { fn } from 'storybook/test'
import { SessionExpiryDialog } from './session-expiry-dialog'

// The warning is open while the store says so: the story gives a session about to end (see the
// decorator in preview.tsx)
const meta = {
  title: 'App/SessionExpiryDialog',
  component: SessionExpiryDialog,
  args: { onSignInAgain: fn() },
  parameters: {
    state: {
      session: {
        user: { id: 'user-1', email: 'paciente@test.com', role: 'patient' },
        expiresAt: '2026-12-18T17:00:00.000Z',
        expiry: 'warning',
        restoring: false,
        signingIn: false,
        signInError: null,
        signingUp: false,
        signUpError: null,
      },
    },
  },
} satisfies Meta<typeof SessionExpiryDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Warning: Story = {}
