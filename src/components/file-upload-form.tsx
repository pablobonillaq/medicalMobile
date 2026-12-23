import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { clinicDate } from '@/config/clinic'
import { useI18n } from '@/i18n/i18n'
import { fileSize, validateFile, type FileError } from '@/medical-records/attachment-rules'
import {
  pickDocument,
  takePhoto,
  type PickError,
  type PickedFile,
  type PickResult,
} from '@/medical-records/pick-file'
import {
  ATTACHMENT_CATEGORIES,
  MAX_ATTACHMENT_DESCRIPTION,
  type AttachmentCategory,
} from '@/medical-records/types'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectUpload, uploadErrorCleared, uploadMyFile } from '@/store/my-record-slice'
import { space } from '@/theme/tokens'
import { Alert } from './ui/alert'
import { AppText } from './ui/app-text'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { ChoiceGroup } from './ui/choice-group'
import { TextField } from './ui/text-field'

// One file for the patient's record, as medical-web's upload form: a document the phone keeps or
// a photo taken now, with its type and an optional description. The rules are checked when the
// file is chosen, so a wrong one is explained before uploading. The doctor reviews it later
export function FileUploadForm() {
  const { t, locale } = useI18n()
  const labels = t.attachments
  const mobile = t.mobile.files
  const dispatch = useAppDispatch()
  const { uploading, error: uploadError } = useAppSelector(selectUpload)
  const [file, setFile] = useState<PickedFile | null>(null)
  const [category, setCategory] = useState<AttachmentCategory>('other')
  const [description, setDescription] = useState('')
  const [fileError, setFileError] = useState<FileError | null>(null)
  const [pickError, setPickError] = useState<PickError | null>(null)
  const [uploaded, setUploaded] = useState(false)

  useEffect(() => {
    dispatch(uploadErrorCleared())
  }, [dispatch])

  // A new choice starts over; changing one's mind keeps the file chosen before
  const choose = (result: PickResult) => {
    if (!result) return
    setUploaded(false)
    if ('error' in result) {
      setPickError(result.error)
      return
    }
    setPickError(null)
    setFile(result.file)
    setFileError(validateFile(result.file))
  }

  const upload = async () => {
    const problem = validateFile(file)
    setFileError(problem)
    if (problem) return
    const result = await dispatch(
      uploadMyFile({
        file: file as PickedFile,
        category,
        description: description.trim() || undefined,
      }),
    )
    if (uploadMyFile.fulfilled.match(result)) {
      setFile(null)
      setCategory('other')
      setDescription('')
      setUploaded(true)
    }
  }

  return (
    <Card>
      <AppText variant="heading">{labels.upload}</AppText>
      <AppText variant="muted">{labels.introPatient}</AppText>
      {uploaded && (
        <Alert variant="success" announce="polite">
          {labels.uploaded}
        </Alert>
      )}
      {uploadError && (
        <Alert variant="danger" title={labels.uploadErrorTitle} announce="assertive">
          {labels.uploadErrors[uploadError]}
        </Alert>
      )}

      <View style={styles.file}>
        <AppText variant="label">{labels.file}</AppText>
        <AppText variant="muted">{labels.fileHint}</AppText>
        <AppText testID="upload-chosen">
          {file
            ? mobile.chosen
                .replace('{name}', file.name)
                .replace('{size}', fileSize(file.size, locale))
            : mobile.noFile}
        </AppText>
        {fileError && (
          <Alert variant="danger" announce="assertive">
            {labels.fieldErrors[fileError]}
          </Alert>
        )}
        {pickError && (
          <Alert variant="danger" announce="assertive">
            {mobile.pickErrors[pickError]}
          </Alert>
        )}
        <View style={styles.pickers}>
          <View style={styles.picker}>
            <Button
              testID="upload-choose"
              variant="secondary"
              onPress={async () => choose(await pickDocument())}
            >
              {mobile.chooseFile}
            </Button>
          </View>
          <View style={styles.picker}>
            <Button
              testID="upload-photo"
              variant="secondary"
              onPress={async () =>
                choose(await takePhoto(mobile.photoName.replace('{date}', clinicDate(new Date()))))
              }
            >
              {mobile.takePhoto}
            </Button>
          </View>
        </View>
      </View>

      <ChoiceGroup
        label={labels.category}
        value={category}
        onChange={setCategory}
        options={ATTACHMENT_CATEGORIES.map((value) => ({
          value,
          label: labels.categories[value],
        }))}
      />
      <TextField
        label={labels.description}
        hint={labels.descriptionHint}
        value={description}
        onChangeText={setDescription}
        maxLength={MAX_ATTACHMENT_DESCRIPTION}
        multiline
      />
      <Button
        testID="upload-submit"
        onPress={upload}
        loading={uploading}
        loadingLabel={labels.submitting}
      >
        {labels.submit}
      </Button>
    </Card>
  )
}

const styles = StyleSheet.create({
  file: { gap: space[2] },
  pickers: { flexDirection: 'row', gap: space[2] },
  picker: { flex: 1 },
})
