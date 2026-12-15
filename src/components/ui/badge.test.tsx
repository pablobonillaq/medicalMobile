import { screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { Badge } from './badge'

describe('Badge', () => {
  it('says the status in words, the color only helps', async () => {
    await renderWithProviders(<Badge>Agendada</Badge>)

    expect(screen.getByText('Agendada')).toHaveStyle({ color: colors.light.foreground })
  })

  it.each([
    ['primary', colors.light.primary],
    ['success', colors.light.success],
    ['warning', colors.light.warning],
    ['danger', colors.light.danger],
  ] as const)('can be %s', async (variant, color) => {
    await renderWithProviders(<Badge variant={variant}>Estado</Badge>)

    expect(screen.getByText('Estado')).toHaveStyle({ color })
  })
})
