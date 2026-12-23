import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, apiRequest } from '@/api/client'
import type { PickedFile } from '@/medical-records/pick-file'
import type {
  Attachment,
  AttachmentCategory,
  AttachmentPage,
  MedicalHistory,
} from '@/medical-records/types'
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

// Why an upload failed, as the form explains it (attachments.uploadErrors in the dictionary)
export type UploadError =
  'invalidData' | 'tooLarge' | 'wrongType' | 'notAllowed' | 'network' | 'unknown'

// The answers of POST /patients/:id/attachments, as in medical-web (attachments-slice.ts): 400 data
// the API did not accept, 413 a file over 10 MB, 415 content that is not a PDF nor an image it
// takes, 403 and 404 a record the patient may not upload to, 0 no answer
const UPLOAD_ERRORS: Record<number, UploadError> = {
  0: 'network',
  400: 'invalidData',
  403: 'notAllowed',
  404: 'notAllowed',
  413: 'tooLarge',
  415: 'wrongType',
}

// A file for the patient's doctor to review, with its type and an optional description. It goes
// as multipart/form-data, as from medical-web's form; React Native reads the file from its uri
export const uploadMyFile = createAsyncThunk<
  Attachment,
  { file: PickedFile; category: AttachmentCategory; description?: string },
  { rejectValue: UploadError }
>('myRecord/uploadFile', async ({ file, category, description }, thunkApi) => {
  try {
    const id = await myPatientId(thunkApi)
    const body = new FormData()
    body.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob)
    body.append('category', category)
    if (description) body.append('description', description)
    const { attachment } = await apiRequest<{ attachment: Attachment }>(
      `/patients/${encodeURIComponent(id)}/attachments`,
      { method: 'POST', body },
    )
    return attachment
  } catch (error) {
    return thunkApi.rejectWithValue(
      (error instanceof ApiError && UPLOAD_ERRORS[error.status]) || 'unknown',
    )
  }
})

type MyRecordState = {
  medicalHistory: { item: MedicalHistory | null; status: LoadStatus }
  files: { items: AttachmentPage['attachments']; status: LoadStatus; page: number; total: number }
  upload: { uploading: boolean; error: UploadError | null }
}

const initialState: MyRecordState = {
  medicalHistory: { item: null, status: 'idle' },
  files: { items: [], status: 'idle', page: 0, total: 0 },
  upload: { uploading: false, error: null },
}

// The signed-in patient's own record, as medical-web's profile pages show it
export const myRecordSlice = createSlice({
  name: 'myRecord',
  initialState,
  reducers: {
    // The form starts without the error of an earlier visit
    uploadErrorCleared: (state) => {
      state.upload.error = null
    },
  },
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
      .addCase(uploadMyFile.pending, (state) => {
        state.upload = { uploading: true, error: null }
      })
      // The new file is the newest: first in the list
      .addCase(uploadMyFile.fulfilled, (state, action) => {
        state.upload.uploading = false
        state.files.items.unshift(action.payload)
        state.files.total += 1
      })
      .addCase(uploadMyFile.rejected, (state, action) => {
        // No payload only if the request was aborted before it ended
        state.upload = { uploading: false, error: action.payload ?? 'unknown' }
      })
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectMyMedicalHistory: (state) => state.medicalHistory,
    selectMyFiles: (state) => state.files,
    selectUpload: (state) => state.upload,
  },
})

export const { uploadErrorCleared } = myRecordSlice.actions
export const { selectMyMedicalHistory, selectMyFiles, selectUpload } = myRecordSlice.selectors
