import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker'
import { launchCamera } from 'react-native-image-picker'

// A file the patient chose on the phone, ready to upload: where it is, and what the API needs to
// know about it. The content is read from uri when it is sent
export type PickedFile = { uri: string; name: string; type: string; size: number }

// Why no file came: the phone has no camera, the app may not use it, or the picker failed
export type PickError = 'cameraUnavailable' | 'permission' | 'unknown'

// The file, why none came, or null when the patient changed their mind
export type PickResult = { file: PickedFile } | { error: PickError } | null

// A PDF or an image the phone keeps, from the system's picker. Other types are left for
// validateFile to explain (attachment-rules.ts)
export async function pickDocument(): Promise<PickResult> {
  try {
    const [document] = await pick({ type: [types.pdf, types.images], mode: 'import' })
    return {
      file: {
        uri: document.uri,
        name: document.name ?? 'archivo',
        type: document.type ?? '',
        size: document.size ?? 0,
      },
    }
  } catch (error) {
    return isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED
      ? null
      : { error: 'unknown' }
  }
}

const CAMERA_ERRORS: Record<string, PickError> = {
  camera_unavailable: 'cameraUnavailable',
  permission: 'permission',
}

// A photo taken now, e.g. of a prescription: a JPEG of at most 2048 px on its longest side, well
// under the 10 MB the API takes. It is not saved to the phone's photos. name: what it is called
// in the record
export async function takePhoto(name: string): Promise<PickResult> {
  const { didCancel, errorCode, assets } = await launchCamera({
    mediaType: 'photo',
    quality: 0.8,
    maxWidth: 2048,
    maxHeight: 2048,
    saveToPhotos: false,
  })
  if (didCancel) return null
  const photo = assets?.[0]
  if (errorCode || !photo?.uri) return { error: CAMERA_ERRORS[errorCode ?? ''] ?? 'unknown' }
  return {
    file: { uri: photo.uri, name, type: photo.type ?? 'image/jpeg', size: photo.fileSize ?? 0 },
  }
}
