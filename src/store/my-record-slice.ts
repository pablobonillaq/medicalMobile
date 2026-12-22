import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '@/api/client'
import type { AttachmentPage, MedicalHistory } from '@/medical-records/types'
import type { Patient } from '@/patients/types'
import type { LoadStatus } from './load-status'
import { fetchProfile } from './profile-slice'
import { sessionExpired, signOut } from './session-slice'

// As medical-web's "Mis archivos" (components/my-files.tsx)
export const MY_FILES_PAGE_SIZE = 10

type ThunkApi = {
  getState: () => unknown
  dispatch: (thunk: ReturnType<typeof fetchProfile>) => { unwrap: () => Promise<Patient> }
}

// The record is under the patient's id: the profile has it, or is read for it once
const myPatientId = async ({ getState, dispatch }: ThunkApi) =>
  (getState() as { profile: { patient: Patient | null } }).profile.patient?.id ??
  (await dispatch(fetchProfile()).unwrap()).id

// What the patient's doctor recorded about their health, to read. null when nothing has been
// recorded yet
export const fetchMyMedicalHistory = createAsyncThunk(
  'myRecord/fetchMedicalHistory',
  async (_: void, thunkApi) => {
    const id = await myPatientId(thunkApi)
    const { medicalHistory } = await apiRequest<{ medicalHistory: MedicalHistory | null }>(
      `/patients/${encodeURIComponent(id)}/medical-history`,
    )
    return medicalHistory
  },
)

// One page of the files of the patient's record, the newest first. The API leaves out the voided
// ones. Page 1 starts the list again; the next pages are added to it
export const fetchMyFiles = createAsyncThunk(
  'myRecord/fetchFiles',
  async (page: number, thunkApi) => {
    const id = await myPatientId(thunkApi)
    const query = new URLSearchParams({ page: String(page), pageSize: String(MY_FILES_PAGE_SIZE) })
    return apiRequest<AttachmentPage>(`/patients/${encodeURIComponent(id)}/attachments?${query}`)
  },
)

type MyRecordState = {
  medicalHistory: { item: MedicalHistory | null; status: LoadStatus }
  files: { items: AttachmentPage['attachments']; status: LoadStatus; page: number; total: number }
}

const initialState: MyRecordState = {
  medicalHistory: { item: null, status: 'idle' },
  files: { items: [], status: 'idle', page: 0, total: 0 },
}

// The signed-in patient's own record, as medical-web's profile pages show it
export const myRecordSlice = createSlice({
  name: 'myRecord',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyMedicalHistory.pending, (state) => {
        state.medicalHistory.status = 'loading'
      })
      .addCase(fetchMyMedicalHistory.fulfilled, (state, action) => {
        state.medicalHistory = { item: action.payload, status: 'loaded' }
      })
      .addCase(fetchMyMedicalHistory.rejected, (state) => {
        state.medicalHistory.status = 'failed'
      })
      .addCase(fetchMyFiles.pending, (state) => {
        state.files.status = 'loading'
      })
      .addCase(fetchMyFiles.fulfilled, (state, { payload }) => {
        state.files = {
          items:
            payload.page === 1
              ? payload.attachments
              : [...state.files.items, ...payload.attachments],
          status: 'loaded',
          page: payload.page,
          total: payload.total,
        }
      })
      .addCase(fetchMyFiles.rejected, (state) => {
        state.files.status = 'failed'
      })
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectMyMedicalHistory: (state) => state.medicalHistory,
    selectMyFiles: (state) => state.files,
  },
})

export const { selectMyMedicalHistory, selectMyFiles } = myRecordSlice.selectors
