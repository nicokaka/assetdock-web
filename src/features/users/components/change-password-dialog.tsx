import { useState } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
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
import { useChangePassword } from '@/features/users/hooks/use-change-password'
import { HttpError } from '@/lib/http-client'
import { isValidPasswordPolicy } from '@/lib/password-policy'

interface ChangePasswordDialogProps {
  userId: string
}

export function ChangePasswordDialog({ userId }: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const changePasswordMutation = useChangePassword({
    userId,
    onSuccess: () => {
      toast.success(
        t('auth.changePassword.success', 'Password changed. Please sign in with your new password.'),
      )
      setOpen(false)
    },
  })

  function resetFormState() {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setValidationError(null)
    changePasswordMutation.reset()
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      resetFormState()
    }
  }

  function clearErrorsOnInput() {
    if (validationError) setValidationError(null)
    if (changePasswordMutation.isError) changePasswordMutation.reset()
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isValidPasswordPolicy(newPassword)) {
      setValidationError(
        t(
          'auth.changePassword.policyError',
          'New password must be 8-72 characters and include at least one uppercase letter, one number, and one special character.',
        ),
      )
      return
    }

    if (newPassword !== confirmPassword) {
      setValidationError(
        t('auth.changePassword.mismatchError', 'New password and confirmation do not match.'),
      )
      return
    }

    setValidationError(null)
    changePasswordMutation.mutate({ currentPassword, newPassword })
  }

  const mutationErrorMessage = changePasswordMutation.isError
    ? changePasswordMutation.error instanceof HttpError && changePasswordMutation.error.message
      ? changePasswordMutation.error.message
      : t('auth.changePassword.error', 'Unable to change your password right now.')
    : null
  const displayError = validationError ?? mutationErrorMessage

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="border-border/80 bg-background/80 hover:bg-accent/80"
          title={t('auth.changePassword.trigger', 'Change password')}
          aria-label={t('auth.changePassword.trigger', 'Change password')}
        >
          <KeyRound className="h-4 w-4 sm:mr-1.5" />
          <span className="hidden sm:inline">
            {t('auth.changePassword.trigger', 'Change password')}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t('auth.changePassword.title', 'Change password')}</DialogTitle>
            <DialogDescription>
              {t(
                'auth.changePassword.description',
                'Update your password. For security reasons, all active sessions will be signed out.',
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="current-password">
                {t('auth.changePassword.currentPasswordLabel', 'Current password')}
              </Label>
              <div className="relative">
                <Input
                  id="current-password"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value)
                    clearErrorsOnInput()
                  }}
                  placeholder={t(
                    'auth.changePassword.currentPasswordPlaceholder',
                    'Enter current password',
                  )}
                  autoComplete="current-password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={
                    showCurrent
                      ? t('auth.login.hidePassword', 'Hide password')
                      : t('auth.login.showPassword', 'Show password')
                  }
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="self-new-password">
                {t('auth.changePassword.newPasswordLabel', 'New password')}
              </Label>
              <div className="relative">
                <Input
                  id="self-new-password"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value)
                    clearErrorsOnInput()
                  }}
                  placeholder={t('auth.changePassword.newPasswordPlaceholder', 'Enter new password')}
                  autoComplete="new-password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={
                    showNew
                      ? t('auth.login.hidePassword', 'Hide password')
                      : t('auth.login.showPassword', 'Show password')
                  }
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordStrengthIndicator password={newPassword} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="confirm-new-password">
                {t('auth.changePassword.confirmPasswordLabel', 'Confirm new password')}
              </Label>
              <div className="relative">
                <Input
                  id="confirm-new-password"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    clearErrorsOnInput()
                  }}
                  placeholder={t(
                    'auth.changePassword.confirmPasswordPlaceholder',
                    'Confirm new password',
                  )}
                  autoComplete="new-password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={
                    showConfirm
                      ? t('auth.login.hidePassword', 'Hide password')
                      : t('auth.login.showPassword', 'Show password')
                  }
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {displayError ? <p className="text-sm text-destructive">{displayError}</p> : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={changePasswordMutation.isPending}
            >
              {t('details.asset.archiveCancel', 'Cancel')}
            </Button>
            <Button
              type="submit"
              disabled={
                changePasswordMutation.isPending ||
                !currentPassword ||
                !newPassword ||
                !confirmPassword
              }
            >
              {changePasswordMutation.isPending
                ? t('auth.changePassword.submitting', 'Updating...')
                : t('auth.changePassword.submit', 'Update password')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
