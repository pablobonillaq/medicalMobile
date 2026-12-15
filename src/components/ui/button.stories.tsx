import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { fn } from 'storybook/test'
import { Button } from './button'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Guardar cambios', onPress: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {}

export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancelar' } }

export const Danger: Story = { args: { variant: 'danger', children: 'Cancelar cita' } }

export const Ghost: Story = { args: { variant: 'ghost', children: 'Más tarde' } }

// Screen readers hear "Guardar cambios, guardando" and that the button is busy
export const Loading: Story = { args: { loading: true, loadingLabel: 'guardando' } }

export const Disabled: Story = { args: { disabled: true } }
