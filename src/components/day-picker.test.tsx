import { fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { renderWithProviders } from '@/test/render'
import { DayPicker } from './day-picker'

// From Tuesday, November 26 to Wednesday, December 11, 2030: three weeks, the last one of two days
function Picker({ onChange }: { onChange: (day: string) => void }) {
  const [day, setDay] = useState('2030-11-27')
  return (
    <DayPicker
      label="Fecha"
      hint="Desde hoy y hasta el 11 de diciembre."
      first="2030-11-26"
      last="2030-12-11"
      value={day}
      onChange={(next) => {
        setDay(next)
        onChange(next)
      }}
    />
  )
}

describe('DayPicker', () => {
  it('shows a week of days, each with a short label and its whole date for screen readers', async () => {
    await renderWithProviders(<Picker onChange={jest.fn()} />)

    expect(screen.getAllByRole('radio')).toHaveLength(7)
    expect(screen.getByRole('radio', { name: 'miércoles, 27 de noviembre de 2030' })).toBeChecked()
    expect(screen.getByText('mié, 27 nov')).toBeOnTheScreen()
    expect(screen.getByText('Desde hoy y hasta el 11 de diciembre.')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Semana anterior' })).toBeDisabled()
  })

  it('chooses a day, and moves a week at a time up to the last day', async () => {
    const onChange = jest.fn()
    await renderWithProviders(<Picker onChange={onChange} />)

    await fireEvent.press(screen.getByRole('radio', { name: 'viernes, 29 de noviembre de 2030' }))
    expect(onChange).toHaveBeenLastCalledWith('2030-11-29')

    await fireEvent.press(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(onChange).toHaveBeenLastCalledWith('2030-12-03')
    await fireEvent.press(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(onChange).toHaveBeenLastCalledWith('2030-12-10')
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Semana siguiente' })).toBeDisabled()

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(onChange).toHaveBeenLastCalledWith('2030-12-03')
  })
})
