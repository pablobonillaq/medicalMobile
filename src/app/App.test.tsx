import { render, screen } from '@testing-library/react-native'
import { useColorScheme } from 'react-native'
import { getApiStatus } from '@/api/health'
import { App } from './App'

jest.mock('@/api/health', () => ({ getApiStatus: jest.fn() }))
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}))

describe('App', () => {
  it('names the clinic and says whether the service is available', async () => {
    jest.mocked(getApiStatus).mockResolvedValue('up')

    await render(<App />)

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
  })

  it('follows the dark theme of the system', async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')
    jest.mocked(getApiStatus).mockResolvedValue('down')

    await render(<App />)

    expect(await screen.findByText('Servicio no disponible')).toHaveStyle({
      color: '#9ca3af',
    })
    expect(screen.getByRole('header')).toHaveStyle({ color: '#f3f4f6' })
  })
})
