import type { Action } from '@reduxjs/toolkit'
import type { SagaIterator } from 'redux-saga'
import { call, takeEvery } from 'redux-saga/effects'
import { clearAttachmentFiles } from '@/medical-records/attachment-files'
import { restoreSession, sessionExpired, signOut } from './session-slice'

// When a session ends: signing out, expiring, or found ended when the app opens
const sessionEnded = (action: Action): boolean =>
  signOut.fulfilled.match(action) ||
  sessionExpired.match(action) ||
  (restoreSession.fulfilled.match(action) && action.payload === null)

// Deletes the files of the record the app saved to open them. Nothing to delete is no failure
export function* forgetAttachmentFiles(): SagaIterator {
  try {
    yield call(clearAttachmentFiles)
  } catch {
    // The cache could not be read: the phone empties it when it needs the space
  }
}

// The files of a patient's record stay on the phone only while their session lasts
export function* attachmentFilesSaga(): SagaIterator {
  yield takeEvery(sessionEnded, forgetAttachmentFiles)
}
