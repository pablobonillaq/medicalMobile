import { expectSaga } from 'redux-saga-test-plan'
import * as matchers from 'redux-saga-test-plan/matchers'
import { throwError } from 'redux-saga-test-plan/providers'
import { clearAttachmentFiles } from '@/medical-records/attachment-files'
import { attachmentFilesSaga, forgetAttachmentFiles } from './attachment-files-saga'
import { restoreSession, sessionExpired, signOut } from './session-slice'

const session = {
  user: { id: 'user-1', email: 'ana@test.com', role: 'patient' as const },
  expiresAt: '',
}

describe('attachmentFilesSaga', () => {
  it.each([
    ['signing out', signOut.fulfilled(undefined, 'request-1')],
    ['the session expiring', sessionExpired()],
    ['no session at launch', restoreSession.fulfilled(null, 'request-1')],
  ])('deletes the saved files after %s', (_when, action) =>
    expectSaga(attachmentFilesSaga)
      .provide([[matchers.call.fn(clearAttachmentFiles), undefined]])
      .call(clearAttachmentFiles)
      .dispatch(action)
      .silentRun(50),
  )

  it('keeps them while the session lasts', () =>
    expectSaga(attachmentFilesSaga)
      .not.call(clearAttachmentFiles)
      .dispatch(restoreSession.fulfilled(session, 'request-1'))
      .silentRun(50))

  it('carries on when the cache cannot be read', () =>
    expectSaga(forgetAttachmentFiles)
      .provide([[matchers.call.fn(clearAttachmentFiles), throwError(new Error('No cache'))]])
      .run())
})
