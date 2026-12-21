import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { fn } from 'storybook/test'
import type { Appointment } from '@/appointments/types'
import { AppointmentCard } from './appointment-card'

// An appointment of a fictitious patient
const appointment: Appointment = {
  id: 'appointment-1',
  status: 'scheduled',
  startsAt: '2030-11-26T15:00:00.000Z',
  endsAt: '2030-11-26T15:45:00.000Z',
  notes: null,
  service: { id: 'service-4', name: 'Ultrasonido', durationMinutes: 45 },
  doctor: { id: 'doctor-3', firstName: 'Luis', lastName: 'Ruiz', specialty: 'Radiología' },
  patient: { id: 'patient-1', firstName: 'Ana', lastName: 'López', phone: '+525512345678' },
}

const meta = {
  title: 'App/AppointmentCard',
  component: AppointmentCard,
  args: { appointment, onPress: fn() },
} satisfies Meta<typeof AppointmentCard>

export default meta
type Story = StoryObj<typeof meta>

export const Scheduled: Story = {}

export const Confirmed: Story = { args: { appointment: { ...appointment, status: 'confirmed' } } }

export const Cancelled: Story = { args: { appointment: { ...appointment, status: 'cancelled' } } }

export const Completed: Story = { args: { appointment: { ...appointment, status: 'completed' } } }
