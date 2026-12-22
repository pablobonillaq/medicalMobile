import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useRef, useState } from 'react'
import type { TextInputInstance, TextInputProps } from 'react-native'
import { ListStatus } from '@/components/list-status'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { SwitchField } from '@/components/ui/switch-field'
import { TextField } from '@/components/ui/text-field'
import { useI18n } from '@/i18n/i18n'
import type { AccountStackParamList } from '@/navigation/account-navigator'
import {
  validateProfile,
  type ProfileFieldErrors,
  type ProfileInput,
} from '@/patients/profile-schema'
import type { Patient } from '@/patients/types'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  fetchProfile,
  saveProfile,
  saveProfileErrorCleared,
  selectProfile,
  selectSaveProfileError,
  selectSavingProfile,
} from '@/store/profile-slice'
import { localToday } from './register-screen'

type ProfileScreenProps = NativeStackScreenProps<AccountStackParamList, 'Profile'>

type TextFieldName = keyof ProfileFieldErrors

// What each text box is, for the keyboard and for autofill
const FIELD_PROPS: Record<TextFieldName, TextInputProps> = {
  firstName: { autoComplete: 'given-name', textContentType: 'givenName' },
  lastName: { autoComplete: 'family-name', textContentType: 'familyName' },
  birthDate: { autoComplete: 'birthdate-full', keyboardType: 'numbers-and-punctuation' },
  phone: { autoComplete: 'tel', textContentType: 'telephoneNumber', keyboardType: 'phone-pad' },
  contactEmail: {
    autoComplete: 'email',
    textContentType: 'emailAddress',
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoCorrect: false,
  },
}

const FIELDS = Object.keys(FIELD_PROPS) as TextFieldName[]

// The form starts with what the API has. The API keeps the phone as +52 and 10 digits; the field
// shows the 10 digits people know, as in medical-web
const inputOf = (patient: Patient): ProfileInput => ({
  firstName: patient.firstName,
  lastName: patient.lastName,
  birthDate: patient.birthDate,
  phone: patient.phone.slice(-10),
  contactEmail: patient.contactEmail ?? '',
  emailRemindersOptIn: patient.emailRemindersOptIn,
  whatsappOptIn: patient.whatsappOptIn,
})

// The patient's profile, as medical-web's profile page: their contact details and how they want
// the reminders of their appointments, and the ways to their record and to who opened it
export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { t } = useI18n()
  const labels = t.profilePage
  const dispatch = useAppDispatch()
  const { patient, status } = useAppSelector(selectProfile)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    dispatch(fetchProfile())
    dispatch(saveProfileErrorCleared())
  }, [dispatch])

  return (
    <Screen
      withHeader
      onRefresh={() => dispatch(fetchProfile())}
      refreshing={status === 'loading' && patient !== null}
      testID="profile-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      {saved && (
        <Alert variant="success" announce="polite">
          {labels.saved}
        </Alert>
      )}
      <ListStatus
        status={status}
        empty={!patient}
        labels={{ ...labels, empty: labels.unavailable }}
        onRetry={() => dispatch(fetchProfile())}
      />
      {/* The key starts the form over with the profile the API gives back after saving */}
      {patient && (
        <ProfileForm
          key={patient.updatedAt}
          patient={patient}
          onSaving={() => setSaved(false)}
          onSaved={() => setSaved(true)}
        />
      )}
      <Card>
        <AppText variant="heading">{labels.medicalRecord}</AppText>
        <AppText variant="muted">{labels.medicalRecordIntro}</AppText>
        <Button
          testID="profile-medical-history"
          variant="secondary"
          onPress={() => navigation.navigate('MedicalHistory')}
        >
          {labels.medicalHistory}
        </Button>
        <Button
          testID="profile-files"
          variant="secondary"
          onPress={() => navigation.navigate('Files')}
        >
          {labels.files}
        </Button>
      </Card>
      <Card>
        <AppText variant="heading">{labels.privacy}</AppText>
        <AppText variant="muted">{labels.privacyIntro}</AppText>
        <Button
          testID="profile-access-log"
          variant="secondary"
          onPress={() => navigation.navigate('AccessLog')}
        >
          {labels.accessLog}
        </Button>
      </Card>
    </Screen>
  )
}

type ProfileFormProps = {
  patient: Patient
  onSaving: () => void
  onSaved: () => void
}

// The fields and the button to save them, with the same rules as medical-web's profile form
function ProfileForm({ patient, onSaving, onSaved }: ProfileFormProps) {
  const { t } = useI18n()
  const labels = t.profilePage
  const dispatch = useAppDispatch()
  const saving = useAppSelector(selectSavingProfile)
  const saveError = useAppSelector(selectSaveProfileError)
  const [input, setInput] = useState(() => inputOf(patient))
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
  const refs = useRef<Partial<Record<TextFieldName, TextInputInstance | null>>>({})

  const change = <Name extends keyof ProfileInput>(name: Name, value: ProfileInput[Name]) =>
    setInput((current) => ({ ...current, [name]: value }))

  // The button ignores presses while saving
  const submit = async () => {
    onSaving()
    const { values, errors } = validateProfile(input, localToday())
    setFieldErrors(errors ?? {})
    if (!values) {
      // A failed check always has a text field with an error (the switches have no rules)
      refs.current[FIELDS.find((field) => errors[field]) as TextFieldName]?.focus()
      return
    }
    const result = await dispatch(saveProfile({ patientId: patient.id, values }))
    if (saveProfile.fulfilled.match(result)) onSaved()
  }

  const errorOf = (field: TextFieldName) => {
    const code = fieldErrors[field]
    const messages: Record<string, string> = labels.fieldErrors[field]
    return code && messages[code]
  }

  const hints: Partial<Record<TextFieldName, string>> = {
    birthDate: t.mobile.register.birthDateHint,
    phone: labels.phoneHint,
    contactEmail: labels.contactEmailHint.replace('{email}', patient.email ?? ''),
  }

  return (
    <>
      {saveError && (
        <Alert variant="danger" title={labels.errorTitle} announce="assertive">
          {labels.errors[saveError]}
        </Alert>
      )}
      <AppText variant="heading">{labels.personal}</AppText>
      {FIELDS.map((field, index) => (
        <TextField
          key={field}
          testID={`profile-${field}`}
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
          testID="profile-email-reminders"
          value={input.emailRemindersOptIn}
          onValueChange={(value) => change('emailRemindersOptIn', value)}
        />
        <SwitchField
          label={labels.whatsappReminders}
          testID="profile-whatsapp-reminders"
          value={input.whatsappOptIn}
          onValueChange={(value) => change('whatsappOptIn', value)}
        />
      </Card>
      <Button
        testID="profile-submit"
        onPress={submit}
        loading={saving}
        loadingLabel={labels.submitting}
      >
        {labels.submit}
      </Button>
    </>
  )
}
