import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useRef, useState } from 'react'
import type { TextInputInstance } from 'react-native'
import { validateLogin, type LoginFieldErrors } from '@/auth/login-schema'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Screen } from '@/components/ui/screen'
import { TextField } from '@/components/ui/text-field'
import { useI18n } from '@/i18n/i18n'
import type { AccountStackParamList } from '@/navigation/account-navigator'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectExpiryStatus,
  selectSignInError,
  selectSigningIn,
  signIn,
} from '@/store/session-slice'

type SignInScreenProps = NativeStackScreenProps<AccountStackParamList, 'SignIn'>

// Sign in with the email and password of the account, as in medical-web's login form. The fields
// are checked before sending, and the first one with a problem gets the focus
export function SignInScreen({ navigation, route }: SignInScreenProps) {
  const { t } = useI18n()
  const labels = t.login
  const dispatch = useAppDispatch()
  const signingIn = useAppSelector(selectSigningIn)
  const signInError = useAppSelector(selectSignInError)
  const expired = useAppSelector(selectExpiryStatus) === 'expired'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const emailRef = useRef<TextInputInstance>(null)
  const passwordRef = useRef<TextInputInstance>(null)

  const submit = () => {
    if (signingIn) return
    const { values, errors } = validateLogin({ email, password })
    setFieldErrors(errors ?? {})
    if (!values) {
      ;(errors.email ? emailRef : passwordRef).current?.focus()
      return
    }
    // A session that starts changes this screen for the account (AccountNavigator)
    dispatch(signIn(values))
  }

  return (
    <Screen>
      <AppText variant="title">{labels.title}</AppText>
      <AppText variant="muted">{labels.intro}</AppText>
      {expired && (
        <Alert variant="warning" announce="assertive">
          {t.sessionExpiry.expired}
        </Alert>
      )}
      {route.params?.created && (
        <Alert variant="success" announce="polite">
          {t.mobile.register.created}
        </Alert>
      )}
      {signInError && (
        <Alert variant="danger" title={labels.errorTitle} announce="assertive">
          {signInError === 'webOnly' ? t.mobile.login.webOnly : labels.errors[signInError]}
        </Alert>
      )}
      <TextField
        ref={emailRef}
        testID="sign-in-email"
        label={labels.email}
        value={email}
        onChangeText={setEmail}
        error={fieldErrors.email && labels.fieldErrors.email[fieldErrors.email]}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        testID="sign-in-password"
        label={labels.password}
        value={password}
        onChangeText={setPassword}
        error={fieldErrors.password && labels.fieldErrors.password[fieldErrors.password]}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button
        testID="sign-in-submit"
        onPress={submit}
        loading={signingIn}
        loadingLabel={labels.submitting}
      >
        {labels.submit}
      </Button>
      <AppText variant="muted">{labels.noAccount}</AppText>
      <Button
        testID="sign-in-register"
        variant="ghost"
        onPress={() => navigation.navigate('Register')}
      >
        {labels.register}
      </Button>
    </Screen>
  )
}
