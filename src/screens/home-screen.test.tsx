import { fireEvent, screen } from '@testing-library/react-native'
import { getApiStatus } from '@/api/health'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { HomeScreen } from './home-screen'

jest.mock('@/api/health', () => ({ getApiStatus: jest.fn(async () => 'up') }))

describe('HomeScreen', () => {
  it('presents the clinic and whether the service is available', async () => {
    await renderWithProviders(<HomeScreen />)

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
    expect(getApiStatus).toHaveBeenCalled()
  })

  it('changes the theme', async () => {
    await renderWithProviders(<HomeScreen />)

    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }))

    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('changes the language, each one named in itself', async () => {
    await renderWithProviders(<HomeScreen />)

    await fireEvent.press(screen.getByRole('radio', { name: 'English' }))

    expect(screen.getByLabelText('Language')).toHaveProp('accessibilityRole', 'radiogroup')
    expect(screen.getByRole('radio', { name: 'Español' })).not.toBeChecked()
    expect(await screen.findByText('Service available')).toBeOnTheScreen()
  })
})
