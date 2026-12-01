import { z } from 'zod'

export const personFormSchema = z.object({
  fullName: z.string().trim().min(1, 'validation.fullNameRequired'),
  email: z.union([z.string().trim().email('validation.emailInvalid'), z.literal('')]).optional(),
  department: z.string().trim().optional(),
  active: z.boolean(),
})

export type PersonFormValues = z.infer<typeof personFormSchema>
