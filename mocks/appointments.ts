import type { Appointment, Availability } from '@/appointments/types'
import type { BookingValues } from '@/store/booking-slice'
import { doctors, services } from './catalog'

const patient = {
  id: '0190a7b2-3333-7000-8000-000000000001',
  firstName: 'Ana',
  lastName: 'López',
  phone: '+525512345678',
}

// An appointment of the fictitious patient, as the API answers it
const appointment = (
  number: number,
  startsAt: string,
  serviceIndex: number,
  doctorIndex: number,
  status: Appointment['status'] = 'scheduled',
): Appointment => {
  const service = services[serviceIndex]
  const doctor = doctors[doctorIndex]
  return {
    id: `0190a7b2-4444-7000-8000-00000000000${number}`,
    status,
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + service.durationMinutes * 60_000).toISOString(),
    notes: null,
    service: { id: service.id, name: service.name, durationMinutes: service.durationMinutes },
    doctor: {
      id: doctor.id,
      firstName: doctor.firstName,
      lastName: doctor.lastName,
      specialty: doctor.specialty,
    },
    patient,
  }
}

// Upcoming (far enough ahead to stay so) and past, the nearest first in each
export const upcomingAppointment = appointment(1, '2030-11-26T15:00:00.000Z', 3, 2)
export const pastAppointment = appointment(2, '2026-11-20T16:00:00.000Z', 0, 0, 'completed')

export const myAppointments = [upcomingAppointment, pastAppointment]

// A new appointment of the fictitious patient, as POST /appointments answers it
export const bookedAppointment = ({
  doctorId,
  serviceId,
  startsAt,
  notes,
}: BookingValues): Appointment => ({
  ...appointment(
    3,
    startsAt,
    services.findIndex(({ id }) => id === serviceId),
    doctors.findIndex(({ id }) => id === doctorId),
  ),
  notes: notes ?? null,
})

// The free times of a doctor on a date: 9:00, 9:45 and 10:30 at the clinic (15:00 UTC and on,
// UTC-6 all year), 45 minutes each, as for an ultrasound
export const availabilityOn = (date: string): Availability => ({
  date,
  timeZone: 'America/Mexico_City',
  durationMinutes: 45,
  slots: [
    ['15:00', '15:45', '09:00'],
    ['15:45', '16:30', '09:45'],
    ['16:30', '17:15', '10:30'],
  ].map(([starts, ends, time]) => ({
    startsAt: `${date}T${starts}:00.000Z`,
    endsAt: `${date}T${ends}:00.000Z`,
    time,
  })),
})

// The day of the upcoming appointment: its time (9:00) is one of the free times
export const testAvailability = availabilityOn('2030-11-26')
