import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { fn } from 'storybook/test'
import { AppText } from './app-text'
import { Button } from './button'
import { Dialog } from './dialog'

const meta = {
  title: 'UI/Dialog',
  component: Dialog,
  args: {
    open: true,
    title: '¿Cancelar esta cita?',
    onClose: fn(),
    children: (
      <>
        <AppText>
          La cita del martes, 26 de noviembre de 2030 a las 9:00 quedará cancelada y el horario se
          liberará para alguien más.
        </AppText>
        <Button variant="danger">Sí, cancelar</Button>
        <Button variant="secondary">Conservar cita</Button>
      </>
    ),
  },
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
