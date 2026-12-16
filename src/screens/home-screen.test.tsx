import { screen } from '@testing-library/react-native'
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

  it('speaks the language chosen', async () => {
    await renderWithProviders(<HomeScreen />, { state: online, locale: 'en' })

    expect(screen.getByText('Service available')).toBeOnTheScreen()
  })
})
