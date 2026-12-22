import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { useState } from 'react'
import { DayPicker } from './day-picker'

// From Tuesday, November 26 to Wednesday, December 11, 2030, a day that changes when pressed
function Days({ initial }: { initial: string }) {
  const [day, setDay] = useState(initial)
  return (
    <DayPicker
      label="Fecha"
      hint="Desde hoy y hasta el miércoles, 11 de diciembre de 2030."
      first="2030-11-26"
      last="2030-12-11"
      value={day}
      onChange={setDay}
    />
  )
}

const meta = {
  title: 'App/DayPicker',
  component: Days,
  args: { initial: '2030-11-26' },
} satisfies Meta<typeof Days>

export default meta
type Story = StoryObj<typeof meta>

export const FirstWeek: Story = {}

// The last week has only the days up to the last one
export const LastWeek: Story = { args: { initial: '2030-12-10' } }
