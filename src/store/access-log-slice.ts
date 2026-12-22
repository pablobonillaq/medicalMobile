import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '@/api/client'
import type { AccessLogEntry, AccessLogPage } from '@/patients/types'
import type { LoadStatus } from './load-status'
import { sessionExpired, signOut } from './session-slice'

// As medical-web's access log page (components/access-log.tsx)
export const ACCESS_LOG_PAGE_SIZE = 20

// One page of who of the staff opened or changed the signed-in patient's record, the latest
// first. The API leaves out the patient's own visits. Page 1 starts the list again; the next
// pages are added to it
export const fetchAccessLog = createAsyncThunk('accessLog/fetch', (page: number) =>
  apiRequest<AccessLogPage>(
    `/patients/me/access-log?${new URLSearchParams({
      page: String(page),
      pageSize: String(ACCESS_LOG_PAGE_SIZE),
    })}`,
  ),
)

type AccessLogState = {
  entries: AccessLogEntry[]
  status: LoadStatus
  page: number
  total: number
}

const initialState: AccessLogState = { entries: [], status: 'idle', page: 0, total: 0 }

export const accessLogSlice = createSlice({
  name: 'accessLog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccessLog.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchAccessLog.fulfilled, (state, { payload }) => ({
        entries: payload.page === 1 ? payload.entries : [...state.entries, ...payload.entries],
        status: 'loaded',
        page: payload.page,
        total: payload.total,
      }))
      .addCase(fetchAccessLog.rejected, (state) => {
        state.status = 'failed'
      })
      // Nothing of one session is left for the next one
      .addCase(signOut.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
  },
  selectors: {
    selectAccessLog: (state) => state,
  },
})

export const { selectAccessLog } = accessLogSlice.selectors
