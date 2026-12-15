import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { TextField } from './text-field'

const meta = {
  title: 'UI/TextField',
  component: TextField,
  args: { label: 'Correo electrónico', keyboardType: 'email-address', autoComplete: 'email' },
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithHint: Story = {
  args: { label: 'Contraseña', hint: 'Al menos 8 caracteres.', secureTextEntry: true },
}

// The error comes first in what screen readers hear, and the border turns red
export const WithError: Story = {
  args: { error: 'Escribe un correo válido, como nombre@ejemplo.com.', defaultValue: 'ana@' },
}
