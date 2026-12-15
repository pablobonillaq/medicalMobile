import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '@/test/render'
import { ChoiceGroup } from './choice-group'

describe('ChoiceGroup', () => {
  it('is a named group of radio buttons that says which one is chosen', async () => {
    const onChange = jest.fn()
    await renderWithProviders(
      <ChoiceGroup
        label="Tema"
        value="light"
        onChange={onChange}
        options={[
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Oscuro' },
        ]}
      />,
    )

    expect(screen.getByLabelText('Tema')).toHaveProp('accessibilityRole', 'radiogroup')
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Oscuro' })).not.toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }))

    expect(onChange).toHaveBeenCalledWith('dark')
  })
})
