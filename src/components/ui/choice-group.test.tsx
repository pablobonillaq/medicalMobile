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

  it('can give an option a longer name for screen readers', async () => {
    await renderWithProviders(
      <ChoiceGroup
        label="Fecha"
        value="2030-11-26"
        onChange={jest.fn()}
        options={[
          {
            value: '2030-11-26',
            label: 'mar 26',
            accessibilityLabel: 'martes, 26 de noviembre de 2030',
            testID: 'day-2030-11-26',
          },
        ]}
      />,
    )

    expect(screen.getByRole('radio', { name: 'martes, 26 de noviembre de 2030' })).toBeChecked()
    expect(screen.getByTestId('day-2030-11-26')).toBeOnTheScreen()
  })
})
