import React, { Fragment, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'

import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { AuditLogItem } from '@/features/audit/types/audit-log'
import { cn } from '@/lib/utils'

type UserLookup = {
  id: string
  fullName: string
  email: string
}

type AuditLogListProps = {
  items: AuditLogItem[]
  usersById?: Map<string, UserLookup>
}

function formatTimestamp(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function hasDetails(details: AuditLogItem['details']): details is Record<string, unknown> {
  return Boolean(
    details && typeof details === 'object' && !Array.isArray(details) && Object.keys(details).length > 0
  )
}

function getTargetHint(details: AuditLogItem['details']): string | null {
  if (!hasDetails(details)) return null
  for (const key of ['assetTag', 'asset_tag', 'email', 'fullName', 'name', 'fileName']) {
    const val = details[key]
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim()
    }
  }
  return null
}

function getResourcePath(item: AuditLogItem): string | null {
  if (!item.resourceId) return null
  const type = item.resourceType?.toLowerCase()
  if (type === 'asset') return `/app/assets/${item.resourceId}`
  if (type === 'user') return `/app/users/${item.resourceId}`
  if (type === 'person') return `/app/people/${item.resourceId}`
  return null
}

function formatEventType(value: string) {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (Array.isArray(value)) {
    return value.map((v) => String(v)).join(', ')
  }
  return JSON.stringify(value)
}

function outcomeVariant(value: AuditLogItem['outcome']) {
  if (value === 'SUCCESS') {
    return 'success' as const
  }

  if (value === 'FAILURE') {
    return 'danger' as const
  }

  return 'muted' as const
}

function renderTargetCell(item: AuditLogItem, t: TFunction) {
  if (!item.resourceType && !item.resourceId) {
    return '—'
  }

  const typeLabel = item.resourceType
    ? t(`audit.resourceTypes.${item.resourceType.toLowerCase()}`, item.resourceType)
    : t('audit.resourceFallback', 'Resource')
  const hint = getTargetHint(item.details)
  const suffix = hint ?? (item.resourceId ? `${item.resourceId.slice(0, 8)}…` : null)
  const label = suffix ? `${typeLabel} · ${suffix}` : typeLabel
  const path = getResourcePath(item)

  if (path) {
    return (
      <Link
        to={path}
        className="text-foreground underline-offset-4 hover:text-primary hover:underline"
      >
        {label}
      </Link>
    )
  }

  return label
}

export const AuditLogList = React.memo(function AuditLogList({ items, usersById }: AuditLogListProps) {
  const { t, i18n } = useTranslation()
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('audit.table.date', 'Time')}</TableHead>
          <TableHead>{t('audit.table.event', 'Event')}</TableHead>
          <TableHead>{t('audit.table.outcome', 'Outcome')}</TableHead>
          <TableHead>{t('audit.table.actor', 'Actor')}</TableHead>
          <TableHead>{t('audit.table.target', 'Target')}</TableHead>
          <TableHead className="w-10 text-right">
            <span className="sr-only">{t('audit.detailsTitle', 'Details')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const itemHasDetails = hasDetails(item.details)
          const isExpanded = itemHasDetails && expandedIds.has(item.id)
          const actorUser = item.actorUserId ? usersById?.get(item.actorUserId) : undefined

          return (
            <Fragment key={item.id}>
              <TableRow>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatTimestamp(item.occurredAt, i18n.language)}
                </TableCell>
                <TableCell className="font-medium">
                  {t(`app.overview.events.${item.eventType}`, formatEventType(item.eventType))}
                </TableCell>
                <TableCell>
                  <Badge variant={outcomeVariant(item.outcome)}>
                    {t(`audit.outcome.${item.outcome?.toLowerCase() ?? 'unknown'}`, (item.outcome ?? 'unknown').toLowerCase())}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {actorUser ? (
                    <Link
                      to={`/app/users/${item.actorUserId}`}
                      title={actorUser.email}
                      className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {actorUser.fullName}
                    </Link>
                  ) : item.actorUserId ? (
                    <Link
                      to={`/app/users/${item.actorUserId}`}
                      className="font-mono text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {item.actorUserId.slice(0, 8)}…
                    </Link>
                  ) : (
                    t('audit.actorSystem', 'System')
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {renderTargetCell(item, t)}
                </TableCell>
                <TableCell className="text-right">
                  {itemHasDetails ? (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.id)}
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? t('audit.hideDetails', 'Hide details')
                          : t('audit.showDetails', 'Show details')
                      }
                      title={
                        isExpanded
                          ? t('audit.hideDetails', 'Hide details')
                          : t('audit.showDetails', 'Show details')
                      }
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 transition-transform duration-150',
                          isExpanded && 'rotate-180'
                        )}
                      />
                    </button>
                  ) : null}
                </TableCell>
              </TableRow>
              {isExpanded && hasDetails(item.details) ? (
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableCell colSpan={6} className="py-3">
                    <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      {Object.entries(item.details).map(([key, value]) => (
                        <div key={key} className="flex flex-col gap-0.5 rounded border border-border/60 bg-background/70 px-2.5 py-1.5">
                          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                            {key}
                          </span>
                          <span className="break-all text-foreground">
                            {formatDetailValue(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ) : null}
            </Fragment>
          )
        })}
      </TableBody>
    </Table>
  )
})
