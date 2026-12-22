import { combineSlices, configureStore } from '@reduxjs/toolkit'
import createSagaMiddleware, { type SagaIterator } from 'redux-saga'
import { all, call } from 'redux-saga/effects'
import { apiHealthSaga } from './api-health-saga'
import { apiStatusSlice } from './api-status-slice'
import { sessionSlice } from './session-slice'
import { sessionExpirySaga } from './session-expiry-saga'
import { catalogSlice } from './catalog-slice'
import { appointmentChangesSlice } from './appointment-changes-slice'
import { myAppointmentsSlice } from './my-appointments-slice'
import { availabilitySlice } from './availability-slice'
import { bookingSlice } from './booking-slice'
import { rescheduleSlice } from './reschedule-slice'
import { accessLogSlice } from './access-log-slice'
import { profileSlice } from './profile-slice'
import { attachmentFilesSaga } from './attachment-files-saga'
import { myRecordSlice } from './my-record-slice'

// As in medical-web: each slice keeps its state under its own name (state.apiStatus)
const rootReducer = combineSlices(
  apiStatusSlice,
  sessionSlice,
  catalogSlice,
  myAppointmentsSlice,
  appointmentChangesSlice,
  availabilitySlice,
  bookingSlice,
  rescheduleSlice,
  profileSlice,
  accessLogSlice,
  myRecordSlice,
)

export type RootState = ReturnType<typeof rootReducer>

function* rootSaga(): SagaIterator {
  yield all([call(apiHealthSaga), call(sessionExpirySaga), call(attachmentFilesSaga)])
}

// Thunks come with Redux Toolkit for requests and their answers; the saga middleware is added for
// the long-running flows. Tests start from any state they need. The sagas are started by
// StoreProvider, so a test of a slice never calls the API on its own
export const makeStore = (preloadedState?: Partial<RootState>) => {
  const sagaMiddleware = createSagaMiddleware()
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sagaMiddleware),
  })

  return Object.assign(store, { runSagas: () => sagaMiddleware.run(rootSaga) })
}

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
