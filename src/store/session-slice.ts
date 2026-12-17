// Adapted from medical-web (src/store/session-slice.ts): the same errors and sign-up flow, with
// the session kept by the app (a Bearer token in the Keychain) instead of a cookie
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { ApiError, apiRequest, setSessionToken } from '@/api/client'
import type { LoginValues } from '@/auth/login-schema'
import type { RegisterValues } from '@/auth/register-schema'
import { deleteSession, readSession, saveSession } from '@/auth/session-storage'
import type { Session, SessionUser } from '@/auth/types'

// Why a sign-in failed, as the form explains it (login.errors in the dictionary)
export type SignInError =
  'invalidCredentials' | 'disabled' | 'tooManyAttempts' | 'network' | 'unknown'

// The answers of POST /auth/token: 401 wrong email or password, 403 disabled account, 429 too
// many failed attempts (rate limit), 0 no answer at all
const SIGN_IN_ERRORS: Record<number, SignInError> = {
  0: 'network',
  401: 'invalidCredentials',
  403: 'disabled',
  429: 'tooManyAttempts',
}

export const signInErrorFor = (error: unknown): SignInError =>
  (error instanceof ApiError && SIGN_IN_ERRORS[error.status]) || 'unknown'

type TokenResponse = {
  user: SessionUser
  token: string
  expiresAt: string
}

// Only what the screens need to know about who is signed in
const sessionUser = ({ id, email, role }: SessionUser): SessionUser => ({ id, email, role })

// The API answers with the user and the session token. The token goes to the Keychain and to the
// API client; the store only keeps who is signed in and until when
export const signIn = createAsyncThunk<Session, LoginValues, { rejectValue: SignInError }>(
  'session/signIn',
  async (credentials, { rejectWithValue }) => {
    try {
      const { user, token, expiresAt } = await apiRequest<TokenResponse>('/auth/token', {
        method: 'POST',
        body: credentials,
      })
      const session = { user: sessionUser(user), expiresAt }
      await saveSession({ ...session, token })
      setSessionToken(token)
      return session
    } catch (error) {
      return rejectWithValue(signInErrorFor(error))
    }
  },
)

// Why a sign-up failed, as the form explains it (register.errors in the dictionary)
export type SignUpError = 'emailTaken' | 'invalidData' | 'tooManyAttempts' | 'network' | 'unknown'

// The answers of POST /auth/register: 409 the email has an account, 400 data the API did not
// accept, 429 too many accounts from the same network (rate limit), 0 no answer at all
const SIGN_UP_ERRORS: Record<number, SignUpError> = {
  0: 'network',
  400: 'invalidData',
  409: 'emailTaken',
  429: 'tooManyAttempts',
}

export const signUpErrorFor = (error: unknown): SignUpError =>
  (error instanceof ApiError && SIGN_UP_ERRORS[error.status]) || 'unknown'

// signedIn: the account was created and the session started. created: the account exists, but
// signing in afterwards failed, so the person signs in by hand
export type SignUpResult = 'signedIn' | 'created'

// Creates the patient account and signs in with it, so the person does not type the password
// twice. The API creates accounts without a session, hence the second request
export const signUp = createAsyncThunk<SignUpResult, RegisterValues, { rejectValue: SignUpError }>(
  'session/signUp',
  async (values, { dispatch, rejectWithValue }) => {
    try {
      await apiRequest('/auth/register', { method: 'POST', body: values })
    } catch (error) {
      return rejectWithValue(signUpErrorFor(error))
    }

    const signedIn = await dispatch(signIn({ email: values.email, password: values.password }))
    return signIn.fulfilled.match(signedIn) ? 'signedIn' : 'created'
  },
)

// The session saved on the phone, at launch. An expired one is deleted. Otherwise the API says
// whether it is still valid (and who it belongs to now): 401 ends it, as a disabled account does;
// without an answer (no network) the saved one is kept, and the next request checks it
export const restoreSession = createAsyncThunk<Session | null>('session/restore', async () => {
  const saved = await readSession()
  if (!saved || new Date(saved.expiresAt).getTime() <= Date.now()) {
    await deleteSession()
    return null
  }

  setSessionToken(saved.token)
  const { token, ...session } = saved
  try {
    const { user } = await apiRequest<{ user: SessionUser }>('/auth/me')
    const current = { ...session, user: sessionUser(user) }
    await saveSession({ ...current, token })
    return current
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      setSessionToken(null)
      await deleteSession()
      return null
    }
    return session
  }
})

// The token cannot be revoked by the API (it expires within the hour): signing out deletes it
// from the phone, and no request carries it anymore
export const signOut = createAsyncThunk('session/signOut', async () => {
  setSessionToken(null)
  await deleteSession()
})

type SessionState = {
  user: SessionUser | null
  // When the session ends (ISO 8601)
  expiresAt: string | null
  // Until the saved session is read at launch, nobody knows whether someone is signed in
  restoring: boolean
  signingIn: boolean
  signInError: SignInError | null
  signingUp: boolean
  signUpError: SignUpError | null
}

const initialState: SessionState = {
  user: null,
  expiresAt: null,
  restoring: true,
  signingIn: false,
  signInError: null,
  signingUp: false,
  signUpError: null,
}

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.restoring = false
        state.user = action.payload?.user ?? null
        state.expiresAt = action.payload?.expiresAt ?? null
      })
      .addCase(signIn.pending, (state) => {
        state.signingIn = true
        state.signInError = null
      })
      .addCase(signIn.fulfilled, (state, action) => {
        state.signingIn = false
        state.user = action.payload.user
        state.expiresAt = action.payload.expiresAt
      })
      .addCase(signIn.rejected, (state, action) => {
        state.signingIn = false
        // No payload only if the request was aborted before it ended
        state.signInError = action.payload ?? 'unknown'
      })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null
        state.expiresAt = null
      })
      .addCase(signUp.pending, (state) => {
        state.signingUp = true
        state.signUpError = null
      })
      .addCase(signUp.fulfilled, (state) => {
        state.signingUp = false
      })
      .addCase(signUp.rejected, (state, action) => {
        state.signingUp = false
        // No payload only if the request was aborted before it ended
        state.signUpError = action.payload ?? 'unknown'
      })
  },
  selectors: {
    selectSessionUser: (state) => state.user,
    selectRestoringSession: (state) => state.restoring,
    selectSigningIn: (state) => state.signingIn,
    selectSignInError: (state) => state.signInError,
    selectSigningUp: (state) => state.signingUp,
    selectSignUpError: (state) => state.signUpError,
  },
})

export const {
  selectSessionUser,
  selectRestoringSession,
  selectSigningIn,
  selectSignInError,
  selectSigningUp,
  selectSignUpError,
} = sessionSlice.selectors
