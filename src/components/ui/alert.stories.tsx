import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { Alert } from './alert'

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: {
    title: 'Tu cita quedó agendada',
    children: 'Te enviaremos un recordatorio un día antes.',
  },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Info: Story = {}

export const Success: Story = { args: { variant: 'success', announce: 'polite' } }

export const Warning: Story = {
  args: {
    variant: 'warning',
    title: 'Faltan pocos lugares',
    children: 'Quedan dos horarios este día.',
  },
}

// Interrupts screen readers: only for errors
export const Danger: Story = {
  args: {
    variant: 'danger',
    announce: 'assertive',
    title: 'No pudimos agendar la cita',
    children: 'El horario ya no está disponible. Elige otro.',
  },
}
