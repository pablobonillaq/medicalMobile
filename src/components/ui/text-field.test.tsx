import { fireEvent, screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { TextField } from './text-field'

describe('TextField', () => {
  it('is named by its label and described by its hint', async () => {
    await renderWithProviders(<TextField label="Correo electrónico" hint="El de tu cuenta." />)

    const input = screen.getByLabelText('Correo electrónico')
    expect(input).toHaveProp('accessibilityHint', 'El de tu cuenta.')
    expect(screen.getByText('El de tu cuenta.')).toBeOnTheScreen()
    expect(input).toHaveStyle({ borderColor: colors.light.input })
  })

  it('says what is wrong first, in the danger color', async () => {
    await renderWithProviders(
      <TextField
        label="Contraseña"
        hint="Al menos 8 caracteres."
        error="Escribe una contraseña."
      />,
    )

    const input = screen.getByLabelText('Contraseña')
    expect(input).toHaveProp(
      'accessibilityHint',
      'Error: Escribe una contraseña. Al menos 8 caracteres.',
    )
    expect(input).toHaveStyle({ borderColor: colors.light.danger })
    expect(screen.getByText('Escribe una contraseña.')).toHaveStyle({ color: colors.light.danger })
  })

  it('shows where the focus is, and still tells who listens', async () => {
    const onFocus = jest.fn()
    const onBlur = jest.fn()
    await renderWithProviders(<TextField label="Nombre" onFocus={onFocus} onBlur={onBlur} />)
    const input = screen.getByLabelText('Nombre')

    await fireEvent(input, 'focus')
    expect(input).toHaveStyle({ borderColor: colors.light.ring, borderWidth: 2 })
    await fireEvent(input, 'blur')

    expect(input).toHaveStyle({ borderColor: colors.light.input, borderWidth: 1 })
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('has no description without hint nor error, and works without focus listeners', async () => {
    await renderWithProviders(<TextField label="Nombre" onChangeText={() => {}} />)

    expect(screen.getByLabelText('Nombre').props.accessibilityHint).toBeUndefined()
    await fireEvent(screen.getByLabelText('Nombre'), 'focus')
    await fireEvent(screen.getByLabelText('Nombre'), 'blur')
  })
})
