import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { HttpError } from '@/lib/http-client'
import { useSetup } from '@/features/setup/hooks/use-setup'
import {
  type SetupFormValues,
  type SetupInput,
  setupFormSchema,
} from '@/features/setup/schemas/setup-schema'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordStrengthIndicator } from '@/features/setup/components/password-strength-indicator'

export function SetupWizardForm() {
  const { t } = useTranslation()
  const setupMutation = useSetup()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const form = useForm<SetupFormValues>({
    resolver: zodResolver(setupFormSchema),
    defaultValues: {
      organizationName: '',
      adminFullName: '',
      adminEmail: '',
      adminPassword: '',
      confirmPassword: '',
    },
  })

  const password = useWatch({ control: form.control, name: 'adminPassword' })

  async function onSubmit(values: SetupFormValues) {
    form.clearErrors('root')

    try {
      await setupMutation.mutateAsync({
        organizationName: values.organizationName,
        adminFullName: values.adminFullName,
        adminEmail: values.adminEmail,
        adminPassword: values.adminPassword,
      })
    } catch (error) {
      if (error instanceof HttpError) {
        if (error.status === 409) {
          form.setError('root', {
            message: t('setup.errorConflict', 'Este sistema já está configurado. Faça login.'),
          })
          return
        }

        if (error.status === 429) {
          form.setError('root', {
            message: t('setup.errorThrottle', 'Muitas tentativas em pouco tempo. Por favor, aguarde 1 minuto e tente novamente.'),
          })
          return
        }

        const body = error.body as { detail?: string; title?: string; violations?: { field: string; message: string }[] } | undefined

        if (error.status === 400 && body?.violations?.length) {
          const fieldMap: Record<string, keyof SetupInput> = {
            organizationName: 'organizationName',
            adminFullName: 'adminFullName',
            adminEmail: 'adminEmail',
            adminPassword: 'adminPassword',
          }
          let mapped = false
          for (const v of body.violations) {
            const field = fieldMap[v.field]
            if (field) {
              form.setError(field, { message: v.message })
              mapped = true
            }
          }
          if (mapped) return
        }

        if (body?.detail) {
          form.setError('root', { message: body.detail })
          return
        }
      }

      form.setError('root', {
        message: t('setup.errorGeneric', 'Não foi possível concluir a configuração. Verifique os dados digitados e tente novamente.'),
      })
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="organizationName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('setup.labels.organizationName', 'Organization name')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="organization"
                  placeholder={t('setup.placeholders.organizationName', 'Acme Corp')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="adminFullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('setup.labels.adminFullName', 'Administrator full name')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  placeholder={t('setup.placeholders.adminFullName', 'Jane Smith')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="adminEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('setup.labels.adminEmail', 'Administrator email')}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t('setup.placeholders.adminEmail', 'admin@company.com')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="adminPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('setup.labels.adminPassword', 'Administrator password')}</FormLabel>
              <div className="relative">
                <FormControl>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="pr-10"
                    placeholder={t('setup.placeholders.adminPassword', 'Create a strong password')}
                    {...field}
                  />
                </FormControl>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={
                    showPassword
                      ? t('auth.login.hidePassword', 'Hide password')
                      : t('auth.login.showPassword', 'Show password')
                  }
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordStrengthIndicator password={password} />
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('setup.labels.confirmPassword', 'Confirm password')}</FormLabel>
              <div className="relative">
                <FormControl>
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="pr-10"
                    placeholder={t('setup.placeholders.confirmPassword', 'Repeat your password')}
                    {...field}
                  />
                </FormControl>
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={
                    showConfirmPassword
                      ? t('auth.login.hidePassword', 'Hide password')
                      : t('auth.login.showPassword', 'Show password')
                  }
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {form.formState.errors.root?.message ? (
          <p className="text-sm text-destructive">{form.formState.errors.root.message}</p>
        ) : null}

        <Button
          className="w-full"
          type="submit"
          disabled={setupMutation.isPending}
        >
          {setupMutation.isPending ? t('setup.submitting', 'Configuring system...') : t('setup.submit', 'Configure and get started')}
        </Button>
      </form>
    </Form>
  )
}
