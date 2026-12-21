// Adapted from medical-web (src/catalog/catalog.ts): the same schemas, read by the app's store
// instead of a server cache (store/catalog-slice.ts)
import { z } from 'zod'

// The clinic writes its catalog in Spanish, whatever the language of the app. In English, those
// texts are marked as Spanish, so screen readers pronounce them in Spanish
export const CATALOG_LANGUAGE = 'es'

// Only what the screens show. Zod drops every other field
const serviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  durationMinutes: z.number(),
})

export type Service = z.infer<typeof serviceSchema>

export const servicesResponseSchema = z.object({ services: z.array(serviceSchema) })

// The public profile of a doctor, as the API gives it to visitors
const doctorSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  specialty: z.string(),
  licenseNumber: z.string(),
  services: z.array(z.object({ id: z.string(), name: z.string() })),
})

export type Doctor = z.infer<typeof doctorSchema>

export const doctorsResponseSchema = z.object({ doctors: z.array(doctorSchema) })
