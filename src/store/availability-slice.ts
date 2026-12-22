import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, apiRequest } from '@/api/client'
import type { Availability, Slot } from '@/appointments/types'
import type { LoadStatus } from './load-status'
import { sessionExpired, signOut } from './session-slice'

export type AvailabilityQuery = { doctorId: string; serviceId: string; date: string }

// The free times of a doctor for a service on a date, as medical-web's getAvailability.
// invalidDate when the API does not accept the question (a date in the past or too far ahead, a
// doctor who does not offer the service): it answers 400 or 404
export const fetchAvailability = createAsyncThunk<
  Availability,
  AvailabilityQuery,
  { rejectValue: 'invalidDate' }
>('availability/fetch', async ({ doctorId, serviceId, date }, { rejectWithValue }) => {
  try {
    return await apiRequest<Availability>(
      `/availability?${new URLSearchParams({ doctorId, serviceId, date })}`,
    )
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      return rejectWithValue('invalidDate')
    }
    throw error
  }
})

type AvailabilityState = {
  // What the times are of, so a screen never shows the times of another day or doctor
  query: AvailabilityQuery | null
  slots: Slot[]
  status: LoadStatus | 'invalidDate'
  // The last question asked: an answer to an earlier one (the patient moved on) is dropped
  requestId: string | null
}

const initialState: AvailabilityState = {
  query: null,
  slots: [],
  status: 'idle',
  requestId: null,
}

// The free times on the screen, to book or to move an appointment
export const availabilitySlice = createSlice({
  name: 'availability',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAvailability.pending, (_state, { meta }) => ({
        query: meta.arg,
        slots: [],
        status: 'loading',
        requestId: meta.requestId,
      }))
      .addCase(fetchAvailability.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return
        state.slots = payload.slots
        state.status = 'loaded'
      })
      .addCase(fetchAvailability.rejected, (state, { payload, meta }) => {
        if (meta.requestId !== state.requestId) return
        state.status = payload ?? 'failed'
      })
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectAvailability: (state) => state,
  },
})

export const { selectAvailability } = availabilitySlice.selectors
