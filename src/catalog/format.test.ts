import { formatMinutes } from './format'

describe('formatMinutes', () => {
  it('says the minutes in the language of the app', () => {
    expect(formatMinutes('es', 30)).toBe('30 minutos')
    expect(formatMinutes('en', 1)).toBe('1 minute')
  })

  it('says "min" on phones whose Intl does not know units', () => {
    const NumberFormat = jest.spyOn(Intl, 'NumberFormat')

    NumberFormat.mockImplementationOnce(() => {
      throw new RangeError('Unsupported style')
    })
    expect(formatMinutes('es', 30)).toBe('30 min')

    // One that ignores the unit gives the number alone
    NumberFormat.mockImplementationOnce(
      () => ({ format: (value: number) => String(value) }) as Intl.NumberFormat,
    )
    expect(formatMinutes('es', 45)).toBe('45 min')
  })
})
