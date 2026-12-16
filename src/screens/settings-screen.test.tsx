import { fireEvent, screen } from '@testing-library/react-native'
import { colors } from '@/theme/tokens'
import { renderWithProviders } from '@/test/render'
import { SettingsScreen } from './settings-screen'

describe('SettingsScreen', () => {
  it('says that the choices are kept on the phone', async () => {
    await renderWithProviders(<SettingsScreen />)

    expect(screen.getByRole('header', { name: 'Ajustes' })).toBeOnTheScreen()
    expect(screen.getByText('El tema y el idioma se guardan en este teléfono.')).toBeOnTheScreen()
  })

  it('changes the theme', async () => {
    await renderWithProviders(<SettingsScreen />)

    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }))

    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked()
    expect(screen.getByRole('header', { name: 'Ajustes' })).toHaveStyle({
      color: colors.dark.foreground,
    })
  })

  it('changes the language, each one named in itself', async () => {
    await renderWithProviders(<SettingsScreen />)

    await fireEvent.press(screen.getByRole('radio', { name: 'English' }))

    expect(screen.getByLabelText('Language')).toHaveProp('accessibilityRole', 'radiogroup')
    expect(screen.getByRole('radio', { name: 'Español' })).not.toBeChecked()
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen()
  })
})
