import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72

export const PASSWORD_UPPERCASE_REGEX = /[A-Z]/
export const PASSWORD_DIGIT_REGEX = /[0-9]/
export const PASSWORD_SPECIAL_REGEX = /[!@#$%^&*()_=+[\]{}|;:'",.<>?/`~-]/

export type PasswordRule = {
  id: 'length' | 'uppercase' | 'number' | 'special'
  labelKey: string
  defaultLabel: string
  test: (password: string) => boolean
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: 'length',
    labelKey: 'passwordPolicy.rules.length',
    defaultLabel: '8–72 characters',
    test: (pw) => pw.length >= PASSWORD_MIN_LENGTH && pw.length <= PASSWORD_MAX_LENGTH,
  },
  {
    id: 'uppercase',
    labelKey: 'passwordPolicy.rules.uppercase',
    defaultLabel: 'One uppercase letter (A-Z)',
    test: (pw) => PASSWORD_UPPERCASE_REGEX.test(pw),
  },
  {
    id: 'number',
    labelKey: 'passwordPolicy.rules.number',
    defaultLabel: 'One number (0-9)',
    test: (pw) => PASSWORD_DIGIT_REGEX.test(pw),
  },
  {
    id: 'special',
    labelKey: 'passwordPolicy.rules.special',
    defaultLabel: 'One special character (!@#$...)',
    test: (pw) => PASSWORD_SPECIAL_REGEX.test(pw),
  },
]

export function isValidPasswordPolicy(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password))
}

export const strongPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'validation.passwordMin')
  .max(PASSWORD_MAX_LENGTH, 'validation.passwordMax')
  .regex(PASSWORD_UPPERCASE_REGEX, 'validation.passwordUppercase')
  .regex(PASSWORD_DIGIT_REGEX, 'validation.passwordNumber')
  .regex(PASSWORD_SPECIAL_REGEX, 'validation.passwordSpecial')
