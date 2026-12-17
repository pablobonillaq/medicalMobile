import { fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { renderWithProviders } from '@/test/render'
import { SwitchField } from './switch-field'

function Reminders() {
  const [value, setValue] = useState(false)
  return <SwitchField label="Recordatorios por correo" value={value} onValueChange={setValue} />
}

describe('SwitchField', () => {
  it('is a switch named by its label, turned on and off from itself or from the label', async () => {
    await renderWithProviders(<Reminders />)
    const reminders = screen.getByRole('switch', { name: 'Recordatorios por correo' })
    expect(reminders).not.toBeChecked()

    await fireEvent(reminders, 'valueChange', true)
    expect(reminders).toBeChecked()

    // The label is hidden from screen readers (the switch already has its name), not from touch
    await fireEvent.press(
      screen.getByText('Recordatorios por correo', { includeHiddenElements: true }),
    )
    expect(reminders).not.toBeChecked()
  })
})
