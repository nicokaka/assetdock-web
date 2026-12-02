import { useState } from 'react'
import { Check, Copy, Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordStrengthIndicator } from '@/components/ui/password-strength-indicator'
import { useSessionQuery } from '@/features/auth/hooks/use-session'
import { useResetPassword } from '@/features/users/hooks/use-reset-password'
import { HttpError } from '@/lib/http-client'
import { isValidPasswordPolicy } from '@/lib/password-policy'

interface AdminResetPasswordDialogProps {
  userId: string
  userRoles: string[]
}

export function AdminResetPasswordDialog({ userId, userRoles }: AdminResetPasswordDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { data: session } = useSessionQuery()

  const resetPasswordMutation = useResetPassword({
    userId,
    onSuccess: () => {
      setValidationError(null)
      setSuccess(true)
      setNewPassword('')
      setShowPassword(false)
      setCopied(false)
      setTimeout(() => {
        setOpen(false)
        setSuccess(false)
      }, 2000)
    },
  })

  // Only ORG_ADMIN and SUPER_ADMIN can reset passwords.
  // ORG_ADMIN cannot reset SUPER_ADMIN passwords.
  // Self-password changes belong in the header ChangePasswordDialog.
  const isSelf = session?.user?.id === userId
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN'
  const isOrgAdmin = session?.user?.role === 'ORG_ADMIN'
  const isTargetSuperAdmin = userRoles.includes('SUPER_ADMIN')

  const canResetPassword = !isSelf && (isSuperAdmin || (isOrgAdmin && !isTargetSuperAdmin))

  if (!canResetPassword) {
    return null
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      setNewPassword('')
      setShowPassword(false)
      setCopied(false)
      setValidationError(null)
      setSuccess(false)
      resetPasswordMutation.reset()
    }
  }

  async function handleCopyPassword() {
    if (!newPassword) return
    try {
      await navigator.clipboard.writeText(newPassword)
      setCopied(true)
      toast.success(t('details.user.passwordCopied', 'Temporary password copied to clipboard.'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard write unavailable in non-HTTPS contexts
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!isValidPasswordPolicy(newPassword)) {
      setValidationError(
        t(
          'auth.changePassword.policyError',
          'New password must be 8-72 characters and include at least one uppercase letter, one number, and one special character.',
        )
      )
      return
    }

    setValidationError(null)
    resetPasswordMutation.mutate({ newPassword })
  }

  const mutationErrorMessage = resetPasswordMutation.isError
    ? resetPasswordMutation.error instanceof HttpError && resetPasswordMutation.error.message
      ? resetPasswordMutation.error.message
      : t('details.user.resetError', 'Failed to reset password.')
    : null
  const displayError = validationError ?? mutationErrorMessage

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
          {t('details.user.resetPasswordTitle', 'Reset password')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t('details.user.resetPasswordTitle', 'Reset user password')}</DialogTitle>
            <DialogDescription>
              {t('details.user.resetPasswordDescription', 'Set a new temporary password for this user. This will revoke all their active sessions and unlock their account if it is locked.')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="new-password">{t('details.user.newPasswordLabel', 'New password')}</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value)
                    setCopied(false)
                    if (validationError) setValidationError(null)
                    if (resetPasswordMutation.isError) resetPasswordMutation.reset()
                  }}
                  placeholder={t('details.user.newPasswordPlaceholder', 'Enter new password')}
                  autoComplete="new-password"
                  className="pr-18"
                  required
                />
                <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {newPassword.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => void handleCopyPassword()}
                      className="rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      aria-label={t('details.user.copyPassword', 'Copy password')}
                      title={t('details.user.copyPassword', 'Copy password')}
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    aria-label={
                      showPassword
                        ? t('auth.login.hidePassword', 'Hide password')
                        : t('auth.login.showPassword', 'Show password')
                    }
                    title={
                      showPassword
                        ? t('auth.login.hidePassword', 'Hide password')
                        : t('auth.login.showPassword', 'Show password')
                    }
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <PasswordStrengthIndicator password={newPassword} />
              {displayError ? (
                <p className="text-sm text-destructive">{displayError}</p>
              ) : null}
              {success ? (
                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  {t('details.user.resetSuccess', 'Password reset successfully. Closing...')}
                </p>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={resetPasswordMutation.isPending || success}
            >
              {t('details.asset.archiveCancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={resetPasswordMutation.isPending || newPassword.length === 0 || success}>
              {resetPasswordMutation.isPending ? t('details.user.resetting', 'Resetting...') : t('details.user.resetConfirm', 'Reset password')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
