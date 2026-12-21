import type { Appointment } from '@/appointments/types'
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
