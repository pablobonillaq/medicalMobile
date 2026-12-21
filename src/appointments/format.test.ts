import { appointmentDate, appointmentTime, calendarDate } from './format'

describe('appointment dates', () => {
  // 15:00 UTC is 9:00 at the clinic (Mexico City, UTC-6)
  const startsAt = '2030-11-26T15:00:00.000Z'

  it('writes the date and the time at the clinic, as each language does', () => {
    expect(appointmentDate(startsAt, 'es')).toBe('martes, 26 de noviembre de 2030')
    expect(appointmentTime(startsAt, 'es')).toBe('9:00')
    expect(appointmentDate(startsAt, 'en')).toBe('Tuesday, November 26, 2030')
    expect(appointmentTime(startsAt, 'en')).toMatch(/^9:00\sAM$/)
  })

  it('writes a date without time as the same day everywhere', () => {
    expect(calendarDate('2030-11-26', 'es')).toBe('martes, 26 de noviembre de 2030')
  })
})
