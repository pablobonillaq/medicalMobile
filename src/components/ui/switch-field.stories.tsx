import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { useState } from 'react'
import { SwitchField } from './switch-field'

// A switch that changes when pressed, as on the registration screen
function Reminders({ initial }: { initial: boolean }) {
  const [value, setValue] = useState(initial)
  return (
    <SwitchField
      label="Quiero recibir recordatorios por correo"
      value={value}
      onValueChange={setValue}
    />
  )
}

const meta = {
  title: 'UI/SwitchField',
  component: Reminders,
  args: { initial: false },
} satisfies Meta<typeof Reminders>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {}

export const On: Story = { args: { initial: true } }
