import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { FileUploadForm } from '@/components/file-upload-form'
import { ListStatus } from '@/components/list-status'
import { Alert } from '@/components/ui/alert'
import { AppText } from '@/components/ui/app-text'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import { openAttachment, type OpenError } from '@/medical-records/attachment-files'
import { attachmentItems } from '@/medical-records/attachment-rules'
import type { AttachmentStatus } from '@/medical-records/types'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchMyFiles, selectMyFiles } from '@/store/my-record-slice'

// The color only helps: the badge always says the status in words (as in medical-web)
const STATUS_VARIANTS = {
  pending_review: 'warning',
  reviewed: 'success',
  voided: 'danger',
} as const satisfies Record<AttachmentStatus, string>

// The files of the patient's record, as medical-web's "Mis archivos": first the form to upload
// one, then the files, the newest first and a page at a time, each with what it is, who uploaded
// it and whether the doctor reviewed it. Pressing Open downloads it and opens it in the phone's
// viewer
export function MyFilesScreen() {
  const { t, locale } = useI18n()
  const labels = t.myFilesPage
  const files = t.attachments
  const mobile = t.mobile.files
  const dispatch = useAppDispatch()
  const { items, status, page, total } = useAppSelector(selectMyFiles)
  // The file being opened, and why the last one did not open
  const [opening, setOpening] = useState<string | null>(null)
  const [openError, setOpenError] = useState<OpenError | null>(null)

  useEffect(() => {
    dispatch(fetchMyFiles(1))
  }, [dispatch])

  const open = async (id: string) => {
    setOpenError(null)
    setOpening(id)
    setOpenError(await openAttachment(items.find((item) => item.id === id)!))
    setOpening(null)
  }

  return (
    <Screen
      withHeader
      onRefresh={() => dispatch(fetchMyFiles(1))}
      refreshing={status === 'loading' && items.length > 0}
      testID="my-files-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <FileUploadForm />
      {openError && (
        <Alert variant="danger" title={mobile.openErrorTitle} announce="assertive">
          {mobile.openErrors[openError]}
        </Alert>
      )}
      <AppText variant="heading">{files.list}</AppText>
      <ListStatus
        status={status}
        empty={items.length === 0}
        labels={{ ...labels, empty: files.none }}
        onRetry={() => dispatch(fetchMyFiles(page + 1))}
      />
      {attachmentItems(items, {
        locale,
        labels: files,
        roles: t.account.roles,
        viewer: 'patient',
      }).map((item) => (
        <Card key={item.id}>
          <AppText variant="heading">{item.name}</AppText>
          <View style={styles.status}>
            <Badge variant={STATUS_VARIANTS[item.status]}>{files.statuses[item.status]}</Badge>
          </View>
          <AppText variant="muted">{item.details}</AppText>
          <AppText variant="muted">{item.uploadedBy}</AppText>
          {item.description && <AppText>{item.description}</AppText>}
          <Button
            testID={`file-open-${item.id}`}
            variant="secondary"
            // "Abrir" alone would not say which file
            accessibilityLabel={[
              mobile.openNamed.replace('{name}', item.name),
              opening === item.id && mobile.opening,
            ]
              .filter(Boolean)
              .join(', ')}
            loading={opening === item.id}
            disabled={opening !== null && opening !== item.id}
            onPress={() => open(item.id)}
          >
            {mobile.open}
          </Button>
        </Card>
      ))}
      {items.length < total && status !== 'failed' && (
        <Button
          variant="secondary"
          loading={status === 'loading'}
          loadingLabel={labels.loading}
          onPress={() => dispatch(fetchMyFiles(page + 1))}
        >
          {files.older}
        </Button>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row' },
})
