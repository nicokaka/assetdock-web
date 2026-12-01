import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email('validation.emailInvalid'),
  password: z.string().min(8, 'validation.passwordMin'),
})

export type LoginInput = z.infer<typeof loginSchema>
