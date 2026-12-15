import { screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { AppText } from './app-text'
import { Card } from './card'
import { Screen } from './screen'

describe('Screen, Card and AppText', () => {
  it('lay out text on the surfaces of the theme, with headers for screen readers', async () => {
    await renderWithProviders(
      <Screen>
        <AppText variant="title">Clínica</AppText>
        <Card>
          <AppText variant="heading">Tus citas</AppText>
          <AppText variant="muted">Ninguna</AppText>
          <AppText>Texto</AppText>
        </Card>
      </Screen>,
      { theme: 'dark' },
    )

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Tus citas' })).toBeOnTheScreen()
    expect(screen.getByText('Ninguna')).toHaveStyle({ color: colors.dark.mutedForeground })
    expect(screen.getByText('Texto')).toHaveStyle({ color: colors.dark.foreground })
    expect(screen.queryByRole('header', { name: 'Texto' })).toBeNull()
  })
})
