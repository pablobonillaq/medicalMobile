import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useRef, useState } from 'react'
import type { TextInputInstance, TextInputProps } from 'react-native'
import {
  validateRegistration,
  type RegisterFieldErrors,
  type RegisterInput,
} from '@/auth/register-schema'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { SwitchField } from '@/components/ui/switch-field'
import { TextField } from '@/components/ui/text-field'
import { useI18n } from '@/i18n/i18n'
import type { AccountStackParamList } from '@/navigation/account-navigator'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectSigningUp, selectSignUpError, signUp } from '@/store/session-slice'

type RegisterScreenProps = NativeStackScreenProps<AccountStackParamList, 'Register'>

type TextFieldName = Exclude<keyof RegisterInput, 'emailRemindersOptIn' | 'whatsappOptIn'>

// Today on the phone, as the date field is written ("2026-12-16"): no birth date can be later
export const localToday = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')

// What each text box is, for the keyboard and for autofill
const FIELD_PROPS: Record<TextFieldName, TextInputProps> = {
  firstName: { autoComplete: 'given-name', textContentType: 'givenName' },
  lastName: { autoComplete: 'family-name', textContentType: 'familyName' },
  birthDate: { autoComplete: 'birthdate-full', keyboardType: 'numbers-and-punctuation' },
  phone: { autoComplete: 'tel', textContentType: 'telephoneNumber', keyboardType: 'phone-pad' },
  email: {
    autoComplete: 'email',
    textContentType: 'emailAddress',
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoCorrect: false,
  },
  password: { autoComplete: 'new-password', textContentType: 'newPassword', secureTextEntry: true },
}

const FIELDS = Object.keys(FIELD_PROPS) as TextFieldName[]

const EMPTY: RegisterInput = {
  firstName: '',
  lastName: '',
  birthDate: '',
  phone: '',
  email: '',
  password: '',
  emailRemindersOptIn: false,
  whatsappOptIn: false,
}

// A patient account, with the same fields and rules as medical-web's registration form. Once it
// is made the person is signed in; if that fails, they sign in by hand
export function RegisterScreen({ navigation }: RegisterScreenProps) {
  const { t } = useI18n()
  const labels = t.register
  const dispatch = useAppDispatch()
  const signingUp = useAppSelector(selectSigningUp)
  const signUpError = useAppSelector(selectSignUpError)
  const [input, setInput] = useState(EMPTY)
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const refs = useRef<Partial<Record<TextFieldName, TextInputInstance | null>>>({})

  const change = <Name extends keyof RegisterInput>(name: Name, value: RegisterInput[Name]) =>
    setInput((current) => ({ ...current, [name]: value }))

  // The button ignores presses while the account is being made
  const submit = async () => {
    const { values, errors } = validateRegistration(input, localToday())
    setFieldErrors(errors ?? {})
    if (!values) {
      // A failed check always has a text field with an error (the switches have no rules)
      refs.current[FIELDS.find((field) => errors[field]) as TextFieldName]?.focus()
      return
    }
    const result = await dispatch(signUp(values))
    if (result.payload === 'created') navigation.navigate('SignIn', { created: true })
  }

  const errorOf = (field: TextFieldName) => {
    const code = fieldErrors[field]
    const messages: Record<string, string> = labels.fieldErrors[field]
    return code && messages[code]
  }

  const hints: Partial<Record<TextFieldName, string>> = {
    birthDate: t.mobile.register.birthDateHint,
    phone: labels.phoneHint,
    password: labels.passwordHint,
  }

  return (
    <Screen testID="register-screen">
      <AppText variant="title">{labels.title}</AppText>
      <AppText variant="muted">{labels.intro}</AppText>
      {signUpError && (
        <Alert variant="danger" title={labels.errorTitle} announce="assertive">
          {labels.errors[signUpError]}
        </Alert>
      )}
      {FIELDS.map((field, index) => (
        <TextField
          key={field}
          testID={`register-${field}`}
          ref={(element) => {
            refs.current[field] = element
          }}
          label={labels[field]}
          hint={hints[field]}
          value={input[field]}
          onChangeText={(value) => change(field, value)}
          error={errorOf(field)}
          returnKeyType={index < FIELDS.length - 1 ? 'next' : 'done'}
          submitBehavior={index < FIELDS.length - 1 ? 'submit' : 'blurAndSubmit'}
          onSubmitEditing={() => refs.current[FIELDS[index + 1]]?.focus()}
          {...FIELD_PROPS[field]}
        />
      ))}
      <Card>
        <AppText variant="label">{labels.reminders}</AppText>
        <SwitchField
          label={labels.emailReminders}
          testID="register-email-reminders"
          value={input.emailRemindersOptIn}
          onValueChange={(value) => change('emailRemindersOptIn', value)}
        />
        <SwitchField
          label={labels.whatsappReminders}
          value={input.whatsappOptIn}
          onValueChange={(value) => change('whatsappOptIn', value)}
        />
      </Card>
      <Button
        testID="register-submit"
        onPress={submit}
        loading={signingUp}
        loadingLabel={labels.submitting}
      >
        {labels.submit}
      </Button>
      <AppText variant="muted">{labels.haveAccount}</AppText>
      <Button variant="ghost" onPress={() => navigation.navigate('SignIn')}>
        {labels.signIn}
      </Button>
    </Screen>
  )
}
