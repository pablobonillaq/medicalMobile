import { fireEvent, screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { HomeScreen } from './home-screen'

// The saga is not running: the status of the API is given
const online = { apiStatus: { status: 'online' as const, checking: false } }

describe('HomeScreen', () => {
  it('presents the clinic and whether the service is available', async () => {
    await renderWithProviders(<HomeScreen />, { state: online })

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(screen.getByText('Servicio disponible')).toBeOnTheScreen()
  })

  it('changes the theme', async () => {
    await renderWithProviders(<HomeScreen />, { state: online })

    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }))

    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('changes the language, each one named in itself', async () => {
    await renderWithProviders(<HomeScreen />, { state: online })

    await fireEvent.press(screen.getByRole('radio', { name: 'English' }))

    expect(screen.getByLabelText('Language')).toHaveProp('accessibilityRole', 'radiogroup')
    expect(screen.getByRole('radio', { name: 'Español' })).not.toBeChecked()
    expect(screen.getByText('Service available')).toBeOnTheScreen()
  })
})
