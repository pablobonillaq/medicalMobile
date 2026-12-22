import type { Attachment, AttachmentPage, MedicalHistory } from '@/medical-records/types'
import { testProfile } from './patients'

// The record of the fictitious patient (./patients), as in medical-web's mocks

// Her medical history, as GET /patients/:id/medical-history answers it. Recorded by Ana Garay
export const testMedicalHistory: MedicalHistory = {
  id: '0190a7b2-7777-7000-8000-000000000001',
  patientId: testProfile.id,
  bloodType: 'O+',
  allergies: 'Polen',
  chronicConditions: null,
  currentMedications: 'Loratadina en primavera',
  surgicalHistory: null,
  familyHistory: 'Diabetes tipo 2 (madre)',
  updatedAt: '2026-11-20T16:20:00.000Z',
  updatedBy: { userId: '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a', name: 'Ana Garay' },
}

// Her files, the newest first, as GET /patients/:id/attachments answers them: a lab result she
// uploaded, still to review, and an ultrasound Luis Ruiz uploaded
export const testAttachments: Attachment[] = [
  {
    id: '0190a7b2-9999-7000-8000-000000000002',
    patientId: testProfile.id,
    clinicalNoteId: null,
    category: 'lab_result',
    description: 'Biometría hemática de noviembre',
    originalName: 'biometria.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 250_880,
    status: 'pending_review',
    reviewedAt: null,
    voidedAt: null,
    voidReason: null,
    createdAt: '2026-12-02T18:30:00.000Z',
    uploadedBy: { id: '7d1f6c2a-4b5e-4f3a-9c8d-1a2b3c4d5e6f', role: 'patient', name: null },
  },
  {
    id: '0190a7b2-9999-7000-8000-000000000001',
    patientId: testProfile.id,
    clinicalNoteId: '0190a7b2-8888-7000-8000-000000000001',
    category: 'imaging',
    description: null,
    originalName: 'ultrasonido-abdominal.png',
    mimeType: 'image/png',
    sizeBytes: 1_887_437,
    status: 'reviewed',
    reviewedAt: '2026-11-26T15:45:00.000Z',
    voidedAt: null,
    voidReason: null,
    createdAt: '2026-11-26T15:45:00.000Z',
    uploadedBy: { id: 'user-ruiz', role: 'doctor', name: 'Luis Ruiz' },
  },
]

export const testAttachmentPage: AttachmentPage = {
  attachments: testAttachments,
  page: 1,
  pageSize: 10,
  total: 2,
}
