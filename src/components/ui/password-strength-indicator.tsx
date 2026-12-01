import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PASSWORD_RULES } from '@/lib/password-policy'
import { cn } from '@/lib/utils'

type PasswordStrengthIndicatorProps = {
  password: string
  alwaysShow?: boolean
}

export function PasswordStrengthIndicator({
  password,
  alwaysShow = true,
}: PasswordStrengthIndicatorProps) {
  const { t } = useTranslation()

  if (!alwaysShow && !password) {
    return null
  }

  const passed = PASSWORD_RULES.filter((rule) => rule.test(password)).length
  const allPassed = passed === PASSWORD_RULES.length
  const hasInput = password.length > 0

  const barColor =
    !hasInput
      ? 'bg-muted'
      : passed <= 2
        ? 'bg-destructive'
        : passed === 3
          ? 'bg-amber-500'
          : 'bg-emerald-600'

  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1">
        {PASSWORD_RULES.map((rule, index) => (
          <div
            key={rule.id}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-200',
              hasInput && index < passed ? barColor : 'bg-muted',
            )}
          />
        ))}
      </div>

      {hasInput ? (
        <div
          className={cn(
            'flex items-center gap-1.5 text-xs font-medium',
            allPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400',
          )}
        >
          {allPassed ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : null}
          <span>
            {allPassed
              ? t('passwordPolicy.valid', 'Valid password — meets security requirements')
              : t('passwordPolicy.incomplete', 'Complete all security requirements below')}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const ok = hasInput && rule.test(password)
          return (
            <span
              key={rule.id}
              className={cn(
                'text-xs transition-colors duration-150',
                ok ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
              )}
            >
              {ok ? '✓' : '○'} {t(rule.labelKey, rule.defaultLabel)}
            </span>
          )
        })}
      </div>
    </div>
  )
}
