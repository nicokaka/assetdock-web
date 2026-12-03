import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LogIn,
  LogOut,
  UserPlus,
  Package,
  PackageCheck,
  PackageX,
  Clock,
  RefreshCw,
  ArrowRight,
  Activity,
  ChevronDown,
  ChevronRight,
  Download,
  KeyRound,
  Shield,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'

import { Card } from '@/components/ui/card'
import { useAuditLogsQuery } from '@/features/audit/hooks/use-audit-logs'
import type { AuditLogItem } from '@/features/audit/types/audit-log'
import { cn } from '@/lib/utils'

const ROLE_PRIORITY: Record<string, number> = {
  SUPER_ADMIN: 0,
  ORG_ADMIN: 1,
  ASSET_MANAGER: 2,
  AUDITOR: 3,
  VIEWER: 4,
}

function getEventIcon(item: AuditLogItem) {
  const { eventType, details } = item
  if (
    eventType === 'PASSWORD_RESET_BY_ADMIN' ||
    (details && !Array.isArray(details) && details.action === 'password_changed')
  ) {
    return <KeyRound className="h-3.5 w-3.5" />
  }
  if (eventType === 'USER_ROLES_UPDATED') return <Shield className="h-3.5 w-3.5" />
  if (eventType.startsWith('LOGIN') || eventType === 'WEB_SESSION_CREATED') {
    return <LogIn className="h-3.5 w-3.5" />
  }
  if (eventType === 'WEB_SESSION_LOGGED_OUT') return <LogOut className="h-3.5 w-3.5" />
  if (eventType === 'WEB_SESSION_EXPIRED') return <Clock className="h-3.5 w-3.5" />
  if (eventType === 'USER_CREATED') return <UserPlus className="h-3.5 w-3.5" />
  if (eventType === 'ASSET_CREATED') return <Package className="h-3.5 w-3.5" />
  if (eventType === 'ASSET_ASSIGNED' || eventType === 'ASSET_CHECKED_OUT') {
    return <PackageCheck className="h-3.5 w-3.5" />
  }
  if (eventType === 'ASSET_UNASSIGNED' || eventType === 'ASSET_CHECKED_IN') {
    return <PackageX className="h-3.5 w-3.5" />
  }
  if (eventType === 'ASSET_EXPORTED') return <Download className="h-3.5 w-3.5" />
  if (eventType === 'ASSET_UPDATED' || eventType === 'USER_UPDATED') {
    return <RefreshCw className="h-3.5 w-3.5" />
  }
  return <Activity className="h-3.5 w-3.5" />
}

function getStringField(details: Record<string, unknown>, key: string): string | null {
  const value = details[key]
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function getEventSubtitle(item: AuditLogItem, t: TFunction): string | null {
  const details = item.details
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    return null
  }

  if (details.action === 'password_changed') {
    return t('app.overview.activity.passwordChanged', 'Password changed')
  }

  if (item.eventType === 'ASSET_EXPORTED') {
    const format = getStringField(details, 'format')
    const count = typeof details.recordCount === 'number' ? details.recordCount : null
    if (format && count !== null) {
      return t('app.overview.activity.exportSummary', {
        format,
        count,
        defaultValue: '{{format}} · {{count}} records',
      })
    }
    if (format) return format
  }

  if (item.eventType === 'USER_ROLES_UPDATED' && Array.isArray(details.newRoles)) {
    const roles = details.newRoles
      .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      .sort((a, b) => (ROLE_PRIORITY[a] ?? 99) - (ROLE_PRIORITY[b] ?? 99) || a.localeCompare(b))
    if (roles.length > 0) {
      const translated = roles.map((r) => t(`userForm.roles.${r.toLowerCase()}`, r))
      return translated.length <= 2
        ? translated.join(', ')
        : `${translated[0]} +${translated.length - 1}`
    }
  }

  for (const field of ['assetTag', 'asset_tag', 'email', 'fullName', 'name']) {
    const value = getStringField(details, field)
    if (value) return value
  }

  const prevStatus =
    getStringField(details, 'previousStatus') ?? getStringField(details, 'old_status')
  const nextStatus =
    getStringField(details, 'newStatus') ?? getStringField(details, 'new_status')
  if (prevStatus && nextStatus) {
    return `${prevStatus} → ${nextStatus}`
  }

  return null
}

function getEventLabel(eventType: string, t: TFunction): string {
  const fallback = eventType.replace(/_/g, ' ').toLowerCase()
  return t(`app.overview.events.${eventType}`, { defaultValue: fallback })
}

function getResourcePath(item: AuditLogItem): string | null {
  if (!item.resourceId) return null
  const type = item.resourceType?.toLowerCase()
  if (type === 'asset') return `/app/assets/${item.resourceId}`
  if (type === 'user') return `/app/users/${item.resourceId}`
  if (type === 'person') return `/app/people/${item.resourceId}`
  return null
}

function timeAgo(iso: string, t: TFunction): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('app.overview.activity.justNow', 'just now')
  if (minutes < 60) return `${minutes}${t('app.overview.activity.mAgo', 'm ago')}`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}${t('app.overview.activity.hAgo', 'h ago')}`
  const days = Math.floor(hours / 24)
  return `${days}${t('app.overview.activity.dAgo', 'd ago')}`
}

function formatFullTimestamp(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

function ActivityItem({
  item,
  t,
  locale,
  isOpen,
}: {
  item: AuditLogItem
  t: TFunction
  locale: string
  isOpen: boolean
}) {
  const isSuccess = item.outcome === 'SUCCESS' || item.outcome === null
  const subtitle = getEventSubtitle(item, t)
  const resourcePath = getResourcePath(item)
  const fullTimestamp = formatFullTimestamp(item.occurredAt, locale)

  const content = (
    <>
      <div
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
          isSuccess ? 'bg-secondary text-muted-foreground' : 'bg-rose-50 text-rose-600'
        )}
      >
        {getEventIcon(item)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium leading-snug text-foreground">
          {getEventLabel(item.eventType, t)}
        </p>
        {subtitle ? (
          <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      <span
        title={fullTimestamp}
        className="shrink-0 text-[10px] text-muted-foreground tabular-nums"
      >
        {timeAgo(item.occurredAt, t)}
      </span>
      {resourcePath ? (
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
      ) : null}
    </>
  )

  if (resourcePath) {
    return (
      <Link
        to={resourcePath}
        tabIndex={isOpen ? 0 : -1}
        className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/40"
      >
        {content}
      </Link>
    )
  }

  return <div className="flex items-center gap-3 py-2.5">{content}</div>
}

export function RecentActivityFeed() {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const query = useAuditLogsQuery({ size: 7 })
  const items = query.data?.items ?? []
  const { t, i18n } = useTranslation()

  const latest = items[0]
  const latestSubtitle = latest ? getEventSubtitle(latest, t) : null

  return (
    <Card className="overflow-hidden border-border/80 bg-card/78 shadow-sm">
      <div className="flex items-center justify-between gap-3 px-6 py-3.5">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
            <Activity className="h-3.5 w-3.5" />
          </div>
          <span className="shrink-0 text-sm font-medium text-foreground">
            {t('app.overview.activity.title', 'Recent Activity')}
          </span>
          {!query.isPending && items.length > 0 ? (
            <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {items.length}
            </span>
          ) : null}
          {!isOpen && !query.isPending && latest ? (
            <span className="hidden min-w-0 items-center gap-2 text-xs text-muted-foreground md:flex">
              <span className="h-3.5 w-px shrink-0 bg-border" />
              <span className="truncate">
                {t('app.overview.activity.latest', 'Latest')}:{' '}
                {getEventLabel(latest.eventType, t)}
                {latestSubtitle ? ` · ${latestSubtitle}` : ''}
              </span>
              <span
                title={formatFullTimestamp(latest.occurredAt, i18n.language)}
                className="shrink-0 text-[11px] tabular-nums"
              >
                {timeAgo(latest.occurredAt, t)}
              </span>
            </span>
          ) : null}
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/app/audit-logs"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {t('app.overview.activity.viewAll', 'View all')}
            <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls={panelId}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border/80 bg-background/80 px-2.5 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="hidden sm:inline">
              {isOpen
                ? t('app.overview.activity.collapse', 'Collapse')
                : t('app.overview.activity.expand', 'Expand')}
            </span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-200',
                isOpen && 'rotate-180'
              )}
            />
          </button>
        </div>
      </div>

      <div
        id={panelId}
        aria-hidden={!isOpen}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border/60 px-6 py-2">
            {query.isPending ? (
              <div className="space-y-2 py-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <div className="h-6 w-6 animate-pulse rounded-full bg-secondary" />
                    <div className="h-3 flex-1 animate-pulse rounded bg-secondary" />
                    <div className="h-3 w-10 animate-pulse rounded bg-secondary" />
                  </div>
                ))}
              </div>
            ) : query.isError ? (
              <p className="py-3 text-xs text-destructive">
                {t('audit.errorTitle', 'Unable to load audit logs')}
              </p>
            ) : items.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                {t('app.overview.activity.noActivity', 'No activity yet.')}
              </p>
            ) : (
              <div className="divide-y divide-border/40">
                {items.map((item) => (
                  <ActivityItem
                    key={item.id}
                    item={item}
                    t={t}
                    locale={i18n.language}
                    isOpen={isOpen}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
