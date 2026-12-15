import { fireEvent, screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { Button } from './button'

describe('Button', () => {
  it('is a button named by its text, in the primary color, that runs its action', async () => {
    const onPress = jest.fn()
    await renderWithProviders(<Button onPress={onPress}>Guardar</Button>)

    const button = screen.getByRole('button', { name: 'Guardar' })
    expect(button).toHaveStyle({ backgroundColor: colors.light.primary, minHeight: 48 })
    await fireEvent.press(button)

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('says it is busy while loading, and ignores presses', async () => {
    const onPress = jest.fn()
    await renderWithProviders(
      <Button loading loadingLabel="guardando" onPress={onPress}>
        Guardar
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Guardar, guardando' })
    expect(button).toBeBusy()
    await fireEvent.press(button)

    expect(onPress).not.toHaveBeenCalled()
  })

  it('says "cargando" by default while loading', async () => {
    await renderWithProviders(<Button loading>Enviar</Button>)

    expect(screen.getByRole('button', { name: 'Enviar, cargando' })).toBeOnTheScreen()
  })

  it('can be disabled', async () => {
    await renderWithProviders(<Button disabled>Enviar</Button>)

    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled()
    expect(screen.getByRole('button')).toHaveStyle({ opacity: 0.7 })
  })

  it.each([
    ['secondary', colors.dark.surface, colors.dark.foreground],
    ['danger', colors.dark.danger, colors.dark.dangerForeground],
    ['ghost', 'transparent', colors.dark.foreground],
  ] as const)('has a %s look, in the dark theme too', async (variant, background, text) => {
    await renderWithProviders(<Button variant={variant}>Cancelar</Button>, { theme: 'dark' })

    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: background })
    expect(screen.getByText('Cancelar')).toHaveStyle({ color: text })
  })
})
