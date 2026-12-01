import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { UserSummary } from '@/features/users/types/user'

type UsersListProps = {
  users: UserSummary[]
}

const statusLabels: Record<string, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  LOCKED: 'Locked',
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORG_ADMIN: 'Org Admin',
  ASSET_MANAGER: 'Asset Manager',
  AUDITOR: 'Auditor',
  VIEWER: 'Viewer',
}

const rolePriority: Record<string, number> = {
  SUPER_ADMIN: 0,
  ORG_ADMIN: 1,
  ASSET_MANAGER: 2,
  AUDITOR: 3,
  VIEWER: 4,
}

function isPrimaryRole(role: string) {
  return role === 'SUPER_ADMIN' || role === 'ORG_ADMIN'
}

function statusVariant(status: UserSummary['status']) {
  switch (status) {
    case 'ACTIVE':
      return 'success' as const
    case 'INACTIVE':
      return 'muted' as const
    case 'LOCKED':
      return 'danger' as const
  }
}

export const UsersList = React.memo(function UsersList({ users }: UsersListProps) {
  const { t } = useTranslation()

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('userForm.labels.status', 'Status')}</TableHead>
          <TableHead>{t('userForm.labels.fullName', 'Name')}</TableHead>
          <TableHead>{t('userForm.labels.email', 'Email')}</TableHead>
          <TableHead>{t('userForm.labels.roles', 'Roles')}</TableHead>
          <TableHead className="text-right">{t('app.assets.table.actions', 'Actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <Badge variant={statusVariant(user.status)}>
                {t(`userForm.status.${user.status.toLowerCase()}`, statusLabels[user.status] ?? user.status)}
              </Badge>
            </TableCell>
            <TableCell>
              <Link
                to={`/app/users/${user.id}`}
                className="font-medium text-foreground transition-colors hover:text-primary"
              >
                {user.fullName}
              </Link>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.email}
            </TableCell>
            <TableCell>
              {(() => {
                const sortedRoles = [...user.roles].sort(
                  (a, b) => (rolePriority[a] ?? 99) - (rolePriority[b] ?? 99) || a.localeCompare(b),
                )
                const allTranslatedLabels = sortedRoles.map((role) =>
                  t(`userForm.roles.${role.toLowerCase()}`, roleLabels[role] ?? role),
                )
                if (sortedRoles.length === 0) {
                  return (
                    <span className="text-sm text-muted-foreground">
                      {t('details.user.noRoles', 'No roles')}
                    </span>
                  )
                }
                if (sortedRoles.length <= 2) {
                  return (
                    <div className="flex flex-wrap gap-1" title={allTranslatedLabels.join(', ')}>
                      {sortedRoles.map((role, index) => (
                        <Badge
                          key={role}
                          variant={isPrimaryRole(role) ? 'secondary' : 'outline'}
                          className="text-[11px]"
                        >
                          {allTranslatedLabels[index]}
                        </Badge>
                      ))}
                    </div>
                  )
                }
                const primaryRole = sortedRoles[0]
                return (
                  <div className="flex flex-wrap gap-1" title={allTranslatedLabels.join(', ')}>
                    <Badge
                      variant={isPrimaryRole(primaryRole) ? 'secondary' : 'outline'}
                      className="text-[11px]"
                    >
                      {allTranslatedLabels[0]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[11px] text-muted-foreground"
                      title={allTranslatedLabels.join(', ')}
                    >
                      +{sortedRoles.length - 1}
                    </Badge>
                  </div>
                )
              })()}
            </TableCell>
            <TableCell className="text-right">
              <Link
                to={`/app/users/${user.id}`}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('app.assets.table.view', 'View')}
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
})
