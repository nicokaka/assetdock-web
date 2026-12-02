import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ImportJob } from '@/features/imports/types/import-job'

type ImportJobSummaryProps = {
  job: ImportJob
}

function formatTimestamp(value: string | null, locale: string, t: TFunction) {
  if (!value) {
    return t('common.notAvailable', 'Not available')
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusVariant(status: string) {
  switch (status) {
    case 'COMPLETED':
      return 'success' as const
    case 'COMPLETED_WITH_ERRORS':
      return 'warning' as const
    case 'FAILED':
      return 'danger' as const
    case 'PROCESSING':
      return 'info' as const
    case 'PENDING':
      return 'warning' as const
    default:
      return 'muted' as const
  }
}

function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function ImportJobSummary({ job }: ImportJobSummaryProps) {
  const { t, i18n } = useTranslation()

  return (
    <Card className="border-border shadow-none">
      <CardHeader className="gap-1">
        <div className="flex items-center gap-3">
          <CardTitle className="text-base font-medium">{job.fileName}</CardTitle>
          <Badge variant={statusVariant(job.status)}>
            {t(`imports.status.${job.status}`, statusLabel(job.status))}
          </Badge>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {job.id.slice(0, 8)}…
        </p>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            {t('imports.table.date', 'Created')}:{' '}
            {formatTimestamp(job.createdAt, i18n.language, t)}
          </div>
          <div>
            {t('imports.table.progress', 'Progress')}: {job.processedRows} / {job.totalRows}
          </div>
          <div>
            {t('imports.table.result', 'Result')}:{' '}
            {t('imports.table.resultSucceeded', '{{count}} succeeded', {
              count: job.successCount,
            })}
            ,{' '}
            {t('imports.table.resultFailed', '{{count}} failed', { count: job.errorCount })}
          </div>
          {job.failureReason ? (
            <div className="sm:col-span-2 text-destructive">
              {t('imports.table.failureReason', 'Failure')}: {job.failureReason}
            </div>
          ) : null}
        </div>

        {job.errors && job.errors.length > 0 ? (
          <div className="max-h-60 overflow-y-auto rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <p className="mb-2 text-xs font-semibold text-destructive">
              {t('imports.table.errorsHeading', 'Row errors ({{count}})', {
                count: job.errors.length,
              })}
            </p>
            <ul className="space-y-1.5 text-xs text-foreground">
              {job.errors.map((err, index) => (
                <li key={`${err.line}-${index}`} className="flex items-start gap-2">
                  <span className="shrink-0 font-mono font-semibold text-destructive">
                    {t('imports.table.errorLine', 'Line {{line}}', { line: err.line })}:
                  </span>
                  <span className="text-muted-foreground">{err.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
