// Adapted from medical-web (src/store/profile-slice.ts): the app reads the profile itself
// (fetchProfile) and keeps it, as the web page does on the server, and forgets it when the
// session ends
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, apiRequest } from '@/api/client'
import type { ProfileValues } from '@/patients/profile-schema'
import type { Patient } from '@/patients/types'
import type { LoadStatus } from './load-status'
import { sessionExpired, signOut } from './session-slice'

// Why saving the profile failed, as the form explains it (profilePage.errors in the dictionary)
export type SaveProfileError = 'invalidData' | 'network' | 'unknown'

// The answers of PATCH /patients/:id: 400 data the API did not accept, 0 no answer at all
const SAVE_PROFILE_ERRORS: Record<number, SaveProfileError> = {
  0: 'network',
  400: 'invalidData',
}

export const saveProfileErrorFor = (error: unknown): SaveProfileError =>
  (error instanceof ApiError && SAVE_PROFILE_ERRORS[error.status]) || 'unknown'

// The signed-in patient's own profile
export const fetchProfile = createAsyncThunk('profile/fetch', async () => {
  const { patient } = await apiRequest<{ patient: Patient }>('/patients/me')
  return patient
})

type SaveProfileArgs = {
  patientId: string
  values: ProfileValues
}

// A request and its answer: a thunk (see ADR 0003). The saved profile replaces the one shown
export const saveProfile = createAsyncThunk<
  Patient,
  SaveProfileArgs,
  { rejectValue: SaveProfileError }
>('profile/save', async ({ patientId, values }, { rejectWithValue }) => {
  try {
    const { patient } = await apiRequest<{ patient: Patient }>(`/patients/${patientId}`, {
      method: 'PATCH',
      body: values,
    })
    return patient
  } catch (error) {
    return rejectWithValue(saveProfileErrorFor(error))
  }
})

type ProfileState = {
  patient: Patient | null
  status: LoadStatus
  saving: boolean
  saveError: SaveProfileError | null
}

const initialState: ProfileState = {
  patient: null,
  status: 'idle',
  saving: false,
  saveError: null,
}

export const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    // The form starts without the error of an earlier visit
    saveProfileErrorCleared: (state) => {
      state.saveError = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.patient = action.payload
        state.status = 'loaded'
      })
      .addCase(fetchProfile.rejected, (state) => {
        state.status = 'failed'
      })
      .addCase(saveProfile.pending, (state) => {
        state.saving = true
        state.saveError = null
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.saving = false
        state.patient = action.payload
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.saving = false
        // No payload only if the request was aborted before it ended
        state.saveError = action.payload ?? 'unknown'
      })
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectProfile: (state) => state,
    selectSavingProfile: (state) => state.saving,
    selectSaveProfileError: (state) => state.saveError,
  },
})

export const { saveProfileErrorCleared } = profileSlice.actions
export const { selectProfile, selectSavingProfile, selectSaveProfileError } = profileSlice.selectors
