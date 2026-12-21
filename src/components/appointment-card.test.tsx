import { upcomingAppointment } from '@mocks/appointments'
import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '@/test/render'
import { AppointmentCard } from './appointment-card'

describe('AppointmentCard', () => {
  it('is one button that opens the appointment', async () => {
    const onPress = jest.fn()
    await renderWithProviders(
      <AppointmentCard appointment={upcomingAppointment} onPress={onPress} />,
    )

    await fireEvent.press(screen.getByRole('button', { name: /Ultrasonido, Luis Ruiz/ }))

    expect(onPress).toHaveBeenCalled()
  })

  it('looks pressed while it is touched', async () => {
    await renderWithProviders(
      <AppointmentCard appointment={upcomingAppointment} onPress={jest.fn()} testOnly_pressed />,
    )

    expect(screen.getByRole('button')).toHaveStyle({ opacity: 0.7 })
  })
})
