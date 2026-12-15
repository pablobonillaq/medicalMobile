import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { useState } from 'react'
import { ChoiceGroup } from './choice-group'

type Theme = 'light' | 'dark' | 'system'

// A choice that changes when pressed, as on the home screen
function ThemeChoice() {
  const [value, setValue] = useState<Theme>('system')
  return (
    <ChoiceGroup
      label="Tema"
      value={value}
      onChange={setValue}
      options={[
        { value: 'light', label: 'Claro' },
        { value: 'dark', label: 'Oscuro' },
        { value: 'system', label: 'Sistema' },
      ]}
    />
  )
}

const meta = {
  title: 'UI/ChoiceGroup',
  component: ThemeChoice,
} satisfies Meta<typeof ThemeChoice>

export default meta
type Story = StoryObj<typeof meta>

export const Theme: Story = {}
