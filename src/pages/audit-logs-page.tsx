import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { TableSkeleton } from '@/components/ui/table-skeleton'
import { AuditLogList } from '@/features/audit/components/audit-log-list'
import { useAuditLogsQuery } from '@/features/audit/hooks/use-audit-logs'
import { useUsersListQuery } from '@/features/users/hooks/use-users'
import { PaginationControls } from '@/components/ui/pagination-controls'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { usePageTitle } from '@/hooks/use-page-title'

// M-6: Keep in sync with backend AuditEventType enum (all 27 values).
const EVENT_TYPE_OPTIONS = [
  // Auth & Session
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'WEB_SESSION_CREATED',
  'WEB_SESSION_LOGGED_OUT',
  'WEB_SESSION_EXPIRED',
  // Users
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DISABLED',
  'USER_LOCKED',
  'USER_UNLOCKED',
  'USER_REACTIVATED',
  'USER_ROLES_UPDATED',
  'PASSWORD_RESET_BY_ADMIN',
  // Assets
  'ASSET_CREATED',
  'ASSET_UPDATED',
  'ASSET_ARCHIVED',
  'ASSET_ASSIGNED',
  'ASSET_UNASSIGNED',
  'ASSET_CHECKED_OUT',
  'ASSET_CHECKED_IN',
  'ASSET_EXPORTED',
  // Catalog
  'CATEGORY_CREATED',
  'CATEGORY_UPDATED',
  'MANUFACTURER_CREATED',
  'MANUFACTURER_UPDATED',
  'LOCATION_CREATED',
  'LOCATION_UPDATED',
  // Imports & System
  'CSV_IMPORT_STARTED',
  'CSV_IMPORT_COMPLETED',
  'CSV_IMPORT_FAILED',
  'SYSTEM_SETUP_COMPLETED',
] as const

export function AuditLogsPage() {
  usePageTitle(useTranslation().t('audit.title', 'Audit Logs'))
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [eventType, setEventType] = useState<string>('all')
  const [actorUserId, setActorUserId] = useState<string>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const usersQuery = useUsersListQuery({ size: 100 })
  const usersById = useMemo(
    () => new Map((usersQuery.data?.items ?? []).map((u) => [u.id, u])),
    [usersQuery.data?.items]
  )

  const from = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined
  const to = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined

  const auditLogsQuery = useAuditLogsQuery({
    page: page - 1,
    size: 20,
    eventType: eventType !== 'all' ? eventType : undefined,
    actorUserId: actorUserId !== 'all' ? actorUserId : undefined,
    from,
    to,
  })

  function handleEventTypeChange(val: string) {
    setEventType(val)
    setPage(1)
  }

  function handleActorChange(val: string) {
    setActorUserId(val)
    setPage(1)
  }

  function clearFilters() {
    setEventType('all')
    setActorUserId('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const hasActiveFilters =
    actorUserId !== 'all' || eventType !== 'all' || Boolean(fromDate) || Boolean(toDate)

  return (
    <section className="space-y-6">
      <PageHeader
        title={
          auditLogsQuery.data
            ? `${t('audit.title', 'Audit Logs')} (${auditLogsQuery.data.totalElements})`
            : t('audit.title', 'Audit Logs')
        }
        description={t('audit.description', 'Review recent security and operational events visible to the current session.')}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Select value={actorUserId} onValueChange={handleActorChange}>
          <SelectTrigger className="w-full sm:w-[220px]">
            <SelectValue placeholder={t('audit.allActors', 'All users')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allActors', 'All users')}</SelectItem>
            {(usersQuery.data?.items ?? []).map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={eventType} onValueChange={handleEventTypeChange}>
          <SelectTrigger className="w-full sm:w-[220px]">
            <SelectValue placeholder={t('audit.allEventTypes', 'All event types')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allEventTypes', 'All event types')}</SelectItem>
            {EVENT_TYPE_OPTIONS.map((type) => {
              const fallbackLabel = type
                .toLowerCase()
                .split('_')
                .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
                .join(' ')
              return (
                <SelectItem key={type} value={type}>
                  {t(`app.overview.events.${type}`, fallbackLabel)}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value)
            setPage(1)
          }}
          aria-label={t('audit.fromDate', 'From date')}
          title={t('audit.fromDate', 'From date')}
          className="w-full sm:w-[160px]"
        />
        <Input
          type="date"
          value={toDate}
          min={fromDate || undefined}
          onChange={(e) => {
            setToDate(e.target.value)
            setPage(1)
          }}
          aria-label={t('audit.toDate', 'To date')}
          title={t('audit.toDate', 'To date')}
          className="w-full sm:w-[160px]"
        />
        {hasActiveFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <X className="mr-1 h-3.5 w-3.5" />
            {t('audit.clearFilters', 'Clear filters')}
          </Button>
        ) : null}
      </div>

      {auditLogsQuery.isPending ? (
        <TableSkeleton columns={6} />
      ) : null}

      {auditLogsQuery.isError ? (
        <Card className="border-border/80 bg-card/78 shadow-sm">
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t('audit.errorTitle', 'Unable to load audit logs right now.')}
          </CardContent>
        </Card>
      ) : null}

      {auditLogsQuery.isSuccess && (auditLogsQuery.data?.items ?? []).length === 0 ? (
        <Card className="border-border/80 bg-card/78 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-medium">{t('audit.emptyTitle', 'No audit logs found')}</CardTitle>
            <CardDescription>
              {hasActiveFilters
                ? t('audit.emptyFilters', 'No entries match the current filters.')
                : t('audit.emptyDescription', 'Audit entries will appear here when activity becomes available for this session.')}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {auditLogsQuery.isSuccess && (auditLogsQuery.data?.items ?? []).length > 0 ? (
        <div className="space-y-4">
          <AuditLogList items={auditLogsQuery.data.items} usersById={usersById} />
          {auditLogsQuery.data.totalPages > 1 ? (
            <PaginationControls
              page={auditLogsQuery.data.page + 1}
              totalPages={auditLogsQuery.data.totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
