import { errorCodes, isErrorWithCode, viewDocument } from '@react-native-documents/viewer'
import { Dirs, FileSystem } from 'react-native-file-access'
import { ApiError, apiDownload } from '@/api/client'
import type { Attachment } from './types'

// The files the app saves to open them: in its private cache, which other apps cannot read, and
// named by their id, not by the patient's file name. They are deleted when the session ends
const PREFIX = 'attachment-'

const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

// Why a file did not open: the phone has no app for it, the API could not be reached, or other
export type OpenError = 'noApp' | 'network' | 'unknown'

export const attachmentPath = ({ id, mimeType }: Pick<Attachment, 'id' | 'mimeType'>) =>
  `${Dirs.CacheDir}/${PREFIX}${id}.${EXTENSIONS[mimeType] ?? 'bin'}`

// Downloads a file of the record with the session and opens it in the phone's viewer (a PDF or
// an image), from where the patient can share it. null when it opened, otherwise why not
export async function openAttachment(attachment: Attachment): Promise<OpenError | null> {
  const path = attachmentPath(attachment)
  try {
    await apiDownload(
      `/patients/${attachment.patientId}/attachments/${attachment.id}/download`,
      path,
    )
  } catch (error) {
    return error instanceof ApiError && error.status === 0 ? 'network' : 'unknown'
  }

  try {
    await viewDocument({
      uri: `file://${path}`,
      mimeType: attachment.mimeType,
      headerTitle: attachment.originalName,
      grantPermissions: 'read',
    })
    return null
  } catch (error) {
    return isErrorWithCode(error) && error.code === errorCodes.UNABLE_TO_OPEN_FILE_TYPE
      ? 'noApp'
      : 'unknown'
  }
}

// Deletes every file saved to open it, so nothing of a session stays on the phone after it
export async function clearAttachmentFiles() {
  const names = await FileSystem.ls(Dirs.CacheDir)
  await Promise.all(
    names
      .filter((name) => name.startsWith(PREFIX))
      .map((name) => FileSystem.unlink(`${Dirs.CacheDir}/${name}`)),
  )
}
