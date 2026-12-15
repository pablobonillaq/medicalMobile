import { render, screen } from '@testing-library/react-native'
import { useColorScheme } from 'react-native'
import { colors } from '@/theme/tokens'
import { App } from './App'

jest.mock('@/api/health', () => ({ getApiStatus: jest.fn(async () => 'up') }))
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}))
jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
  locale: 'es-MX',
} as Intl.ResolvedDateTimeFormatOptions)

describe('App', () => {
  it("opens in the phone's language and theme", async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')

    await render(<App />)

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked()
    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('follows a phone in the light theme too', async () => {
    jest.mocked(useColorScheme).mockReturnValue('light')

    await render(<App />)

    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Clínica' })).toHaveStyle({
      color: colors.light.foreground,
    })
  })
})
