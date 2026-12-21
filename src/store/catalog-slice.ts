import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiRequest } from '@/api/client'
import {
  doctorsResponseSchema,
  servicesResponseSchema,
  type Doctor,
  type Service,
} from '@/catalog/catalog'

// idle: not asked yet. failed: the API could not be reached, failed or answered something
// unexpected; the items of the last answer are kept, so a failed refresh hides nothing
export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'failed'

type Loadable<T> = { items: T[]; status: LoadStatus }

type CatalogState = { services: Loadable<Service>; doctors: Loadable<Doctor> }

type ThunkState = { catalog: CatalogState }

const initialState: CatalogState = {
  services: { items: [], status: 'idle' },
  doctors: { items: [], status: 'idle' },
}

// The clinic's active services. A request and its answer, so a thunk (as in medical-web). Not
// asked again while an answer is on its way
export const fetchServices = createAsyncThunk<Service[], void, { state: ThunkState }>(
  'catalog/fetchServices',
  async () => servicesResponseSchema.parse(await apiRequest('/services')).services,
  { condition: (_, { getState }) => getState().catalog.services.status !== 'loading' },
)

// The active doctors with the services they offer, sorted by last name
export const fetchDoctors = createAsyncThunk<Doctor[], void, { state: ThunkState }>(
  'catalog/fetchDoctors',
  async () => doctorsResponseSchema.parse(await apiRequest('/doctors')).doctors,
  { condition: (_, { getState }) => getState().catalog.doctors.status !== 'loading' },
)

export const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchServices.pending, (state) => {
        state.services.status = 'loading'
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.services = { items: action.payload, status: 'loaded' }
      })
      .addCase(fetchServices.rejected, (state) => {
        state.services.status = 'failed'
      })
      .addCase(fetchDoctors.pending, (state) => {
        state.doctors.status = 'loading'
      })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.doctors = { items: action.payload, status: 'loaded' }
      })
      .addCase(fetchDoctors.rejected, (state) => {
        state.doctors.status = 'failed'
      })
  },
  selectors: {
    selectServices: (state) => state.services,
    selectDoctors: (state) => state.doctors,
  },
})

export const { selectServices, selectDoctors } = catalogSlice.selectors
