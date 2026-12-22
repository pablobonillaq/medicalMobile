import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { ApiError, apiRequest } from '@/api/client'
import type { Appointment, AppointmentPage } from '@/appointments/types'
import { cancelAppointment, confirmAppointment } from './appointment-changes-slice'
import { bookAppointment } from './booking-slice'
import type { LoadStatus } from './load-status'
import { rescheduleAppointment } from './reschedule-slice'
import { sessionExpired, signOut } from './session-slice'

// The upcoming appointments fit in one answer; the past ones come a page at a time, as in
// medical-web (my-appointments.tsx)
export const UPCOMING_PAGE_SIZE = 100
export const PAST_PAGE_SIZE = 10

const appointmentsQuery = (when: 'upcoming' | 'past', page: number, now: Date) =>
  new URLSearchParams({
    [when === 'upcoming' ? 'from' : 'to']: now.toISOString(),
    order: when === 'upcoming' ? 'asc' : 'desc',
    page: String(page),
    pageSize: String(when === 'upcoming' ? UPCOMING_PAGE_SIZE : PAST_PAGE_SIZE),
  })

// The signed-in patient's upcoming appointments, the nearest first. The API only answers with
// the patient's own, whatever the query says
export const fetchUpcoming = createAsyncThunk('myAppointments/fetchUpcoming', () =>
  apiRequest<AppointmentPage>(`/appointments?${appointmentsQuery('upcoming', 1, new Date())}`),
)

// One page of the past appointments, the latest first. Page 1 starts the list again; the next
// pages are added to it
export const fetchPast = createAsyncThunk('myAppointments/fetchPast', (page: number) =>
  apiRequest<AppointmentPage>(`/appointments?${appointmentsQuery('past', page, new Date())}`),
)

// One appointment. notFound when it does not exist or is someone else's: the API answers 404
// for both, so it never reveals other patients' appointments
export const fetchAppointment = createAsyncThunk<Appointment, string, { rejectValue: 'notFound' }>(
  'myAppointments/fetchAppointment',
  async (id, { rejectWithValue }) => {
    try {
      const { appointment } = await apiRequest<{ appointment: Appointment }>(
        `/appointments/${encodeURIComponent(id)}`,
      )
      return appointment
    } catch (error) {
      if (error instanceof ApiError && [400, 404].includes(error.status)) {
        return rejectWithValue('notFound')
      }
      throw error
    }
  },
)

type MyAppointmentsState = {
  upcoming: { items: Appointment[]; status: LoadStatus }
  past: { items: Appointment[]; status: LoadStatus; page: number; total: number }
  // The appointment on the screen
  current: { item: Appointment | null; status: LoadStatus | 'notFound' }
}

const initialState: MyAppointmentsState = {
  upcoming: { items: [], status: 'idle' },
  past: { items: [], status: 'idle', page: 0, total: 0 },
  current: { item: null, status: 'idle' },
}

// A change to an appointment, wherever it shows
const replace = (state: MyAppointmentsState, appointment: Appointment) => {
  const update = (items: Appointment[]) =>
    items.map((item) => (item.id === appointment.id ? appointment : item))
  state.upcoming.items = update(state.upcoming.items)
  state.past.items = update(state.past.items)
  if (state.current.item?.id === appointment.id) state.current.item = appointment
}

const changed = (state: MyAppointmentsState, action: PayloadAction<Appointment>) => {
  replace(state, action.payload)
}

// A new appointment, or one at a new time: it is upcoming, among the others by date, and the
// screen it opens on shows it without waiting for the API
const placed = (state: MyAppointmentsState, { payload }: PayloadAction<Appointment>) => {
  state.upcoming.items = [
    ...state.upcoming.items.filter(({ id }) => id !== payload.id),
    payload,
  ].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  state.current = { item: payload, status: 'loaded' }
}

export const myAppointmentsSlice = createSlice({
  name: 'myAppointments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUpcoming.pending, (state) => {
        state.upcoming.status = 'loading'
      })
      .addCase(fetchUpcoming.fulfilled, (state, action) => {
        state.upcoming = { items: action.payload.appointments, status: 'loaded' }
      })
      .addCase(fetchUpcoming.rejected, (state) => {
        state.upcoming.status = 'failed'
      })
      .addCase(fetchPast.pending, (state) => {
        state.past.status = 'loading'
      })
      .addCase(fetchPast.fulfilled, (state, { payload }) => {
        state.past = {
          items:
            payload.page === 1
              ? payload.appointments
              : [...state.past.items, ...payload.appointments],
          status: 'loaded',
          page: payload.page,
          total: payload.total,
        }
      })
      .addCase(fetchPast.rejected, (state) => {
        state.past.status = 'failed'
      })
      .addCase(fetchAppointment.pending, (state, action) => {
        // What the list already has shows at once, while the API answers
        const listed = [...state.upcoming.items, ...state.past.items].find(
          ({ id }) => id === action.meta.arg,
        )
        state.current = {
          item: state.current.item?.id === action.meta.arg ? state.current.item : (listed ?? null),
          status: 'loading',
        }
      })
      .addCase(fetchAppointment.fulfilled, (state, action) => {
        state.current = { item: action.payload, status: 'loaded' }
        replace(state, action.payload)
      })
      .addCase(fetchAppointment.rejected, (state, action) => {
        state.current.status = action.payload ?? 'failed'
        if (action.payload) state.current.item = null
      })
      .addCase(confirmAppointment.fulfilled, changed)
      .addCase(cancelAppointment.fulfilled, changed)
      .addCase(bookAppointment.fulfilled, placed)
      .addCase(rescheduleAppointment.fulfilled, placed)
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectUpcoming: (state) => state.upcoming,
    selectPast: (state) => state.past,
    selectCurrentAppointment: (state) => state.current,
  },
})

export const { selectUpcoming, selectPast, selectCurrentAppointment } =
  myAppointmentsSlice.selectors
