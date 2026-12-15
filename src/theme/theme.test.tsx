import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import { ThemeProvider, useTheme, type ThemePreference } from './theme'
import { colors } from './tokens'

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}))

const themeHook = (initialPreference?: ThemePreference) =>
  renderHook(() => useTheme(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ThemeProvider initialPreference={initialPreference}>{children}</ThemeProvider>
    ),
  })

describe('ThemeProvider', () => {
  it("follows the phone's theme by default, and light when it has none", async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')
    const { result } = await themeHook()
    expect(result.current).toMatchObject({ preference: 'system', scheme: 'dark' })
    expect(result.current.colors).toEqual(colors.dark)

    jest.mocked(useColorScheme).mockReturnValue(null)
    const { result: none } = await themeHook()
    expect(none.current.scheme).toBe('light')
  })

  it("keeps the person's choice over the phone's", async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')
    const { result } = await themeHook('light')
    expect(result.current.scheme).toBe('light')

    await act(() => result.current.setPreference('dark'))

    expect(result.current).toMatchObject({ preference: 'dark', scheme: 'dark' })
  })

  it('is only available inside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})

    await expect(renderHook(() => useTheme())).rejects.toThrow(
      'useTheme must be used inside ThemeProvider',
    )
  })
})
