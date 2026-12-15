import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { Badge } from './badge'

const meta = {
  title: 'UI/Badge',
  component: Badge,
  args: { children: 'Agendada' },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}

export const Primary: Story = { args: { variant: 'primary', children: 'Confirmada' } }

export const Success: Story = { args: { variant: 'success', children: 'Atendida' } }

export const Warning: Story = { args: { variant: 'warning', children: 'Pendiente' } }

export const Danger: Story = { args: { variant: 'danger', children: 'Cancelada' } }
