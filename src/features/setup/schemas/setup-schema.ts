import { z } from 'zod'

import { strongPasswordSchema } from '@/lib/password-policy'

export const setupSchema = z.object({
  organizationName: z
    .string()
    .min(2, 'validation.orgNameMin')
    .max(200, 'validation.orgNameMax'),
  adminFullName: z
    .string()
    .min(2, 'validation.fullNameMin')
    .max(200, 'validation.fullNameMax'),
  adminEmail: z.email('validation.emailInvalid'),
  adminPassword: strongPasswordSchema,
})

export const setupFormSchema = setupSchema
  .extend({
    confirmPassword: z.string().min(1, 'validation.confirmPasswordRequired'),
  })
  .refine((data) => data.adminPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'validation.passwordMismatch',
  })

export type SetupInput = z.infer<typeof setupSchema>
export type SetupFormValues = z.infer<typeof setupFormSchema>
