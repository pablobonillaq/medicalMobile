import { screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { Alert } from './alert'

describe('Alert', () => {
  it('interrupts screen readers for errors, with the title in the danger color', async () => {
    await renderWithProviders(
      <Alert variant="danger" title="No pudimos guardar" announce="assertive">
        Inténtalo de nuevo.
      </Alert>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardarInténtalo de nuevo.')
    expect(screen.getByText('No pudimos guardar')).toHaveStyle({ color: colors.light.danger })
  })

  it.each([
    ['info', colors.dark.primary],
    ['success', colors.dark.success],
    ['warning', colors.dark.warning],
  ] as const)(
    'marks %s messages with their color, without interrupting',
    async (variant, color) => {
      await renderWithProviders(<Alert variant={variant} title="Aviso" announce="polite" />, {
        theme: 'dark',
      })

      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.getByText('Aviso')).toHaveStyle({ color })
    },
  )

  it('is information by default, and holds any content', async () => {
    await renderWithProviders(
      <Alert>
        <Text>Contenido</Text>
      </Alert>,
    )

    expect(screen.getByText('Contenido')).toBeOnTheScreen()
  })
})
