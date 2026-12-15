import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { AppText } from './app-text'
import { Badge } from './badge'
import { Card } from './card'

const meta = {
  title: 'UI/Card',
  component: Card,
  args: {
    children: (
      <>
        <AppText variant="heading">Consulta general</AppText>
        <AppText variant="muted">Lunes 21 de diciembre, 10:00 · Ana Garay</AppText>
        <Badge variant="primary">Confirmada</Badge>
      </>
    ),
  },
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Appointment: Story = {}
