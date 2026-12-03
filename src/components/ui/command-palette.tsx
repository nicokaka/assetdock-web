import { useTranslation } from 'react-i18next'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileUp,
  History,
  LayoutDashboard,
  Loader2,
  Monitor,
  Plus,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { assetStatusLabels, assetStatusVariant } from '@/features/assets/constants/labels'
import { useSessionQuery } from '@/features/auth/hooks/use-session'
import {
  canImportAssets,
  canManageAssets,
  canManagePeople,
  canManageUsers,
  canViewAuditLogs,
  canViewImports,
  canViewUsers,
} from '@/features/auth/utils/permissions'
import { useGlobalSearch } from '@/features/search/hooks/use-search'
import { useDebounce } from '@/hooks/use-debounce'

function userStatusVariant(status?: string) {
  switch (status) {
    case 'ACTIVE':
      return 'success' as const
    case 'LOCKED':
      return 'danger' as const
    case 'INACTIVE':
      return 'muted' as const
    default:
      return 'outline' as const
  }
}

export function CommandPalette() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 300)
  const trimmed = debouncedQuery.trim()
  const liveTrimmed = query.trim()
  const navigate = useNavigate()

  const sessionQuery = useSessionQuery()
  const role = sessionQuery.data?.user.role

  const { data, isFetching, isError } = useGlobalSearch(trimmed)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((prev) => {
          if (prev) setQuery('')
          return !prev
        })
      }
    }

    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) {
      setQuery('')
    }
  }

  const runCommand = (command: () => void) => {
    setOpen(false)
    setQuery('')
    command()
  }

  const quickActions = useMemo(() => {
    const list: Array<{ id: string; label: string; path: string; icon: React.ReactNode }> = []
    if (canManageAssets(role)) {
      list.push({
        id: 'action-new-asset',
        label: t('search.actions.newAsset', 'New asset'),
        path: '/app/assets/new',
        icon: <Plus className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    if (canManagePeople(role)) {
      list.push({
        id: 'action-new-person',
        label: t('search.actions.newPerson', 'New person'),
        path: '/app/people/new',
        icon: <UserPlus className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    if (canManageUsers(role)) {
      list.push({
        id: 'action-new-user',
        label: t('search.actions.newUser', 'New user'),
        path: '/app/users/new',
        icon: <ShieldCheck className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    if (canImportAssets(role)) {
      list.push({
        id: 'action-import-csv',
        label: t('search.actions.importCsv', 'Import CSV'),
        path: '/app/imports',
        icon: <FileUp className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    return list
  }, [role, t])

  const navItems = useMemo(() => {
    const list: Array<{ id: string; label: string; path: string; icon: React.ReactNode }> = [
      {
        id: 'nav-overview',
        label: t('search.nav.overview', 'Go to Overview'),
        path: '/app',
        icon: <LayoutDashboard className="mr-2 h-4 w-4 text-muted-foreground" />,
      },
      {
        id: 'nav-assets',
        label: t('search.nav.assets', 'Go to Assets'),
        path: '/app/assets',
        icon: <Monitor className="mr-2 h-4 w-4 text-muted-foreground" />,
      },
      {
        id: 'nav-people',
        label: t('search.nav.people', 'Go to People'),
        path: '/app/people',
        icon: <Users className="mr-2 h-4 w-4 text-muted-foreground" />,
      },
    ]
    if (canViewUsers(role)) {
      list.push({
        id: 'nav-users',
        label: t('search.nav.users', 'Go to Users'),
        path: '/app/users',
        icon: <User className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    if (canViewImports(role)) {
      list.push({
        id: 'nav-imports',
        label: t('search.nav.imports', 'Go to Imports'),
        path: '/app/imports',
        icon: <FileUp className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    if (canViewAuditLogs(role)) {
      list.push({
        id: 'nav-audit',
        label: t('search.nav.auditLogs', 'Go to Audit Logs'),
        path: '/app/audit-logs',
        icon: <History className="mr-2 h-4 w-4 text-muted-foreground" />,
      })
    }
    return list
  }, [role, t])

  const filteredQuickActions = useMemo(() => {
    if (!liveTrimmed) return quickActions
    const q = liveTrimmed.toLowerCase()
    return quickActions.filter((item) => item.label.toLowerCase().includes(q))
  }, [quickActions, liveTrimmed])

  const filteredNavItems = useMemo(() => {
    if (!liveTrimmed) return navItems
    const q = liveTrimmed.toLowerCase()
    return navItems.filter((item) => item.label.toLowerCase().includes(q))
  }, [navItems, liveTrimmed])

  const hasAssets = Boolean(data?.assets && data.assets.length > 0)
  const hasPeople = Boolean(data?.people && data.people.length > 0)
  const hasUsers = Boolean(data?.users && data.users.length > 0)
  const hasServerResults = hasAssets || hasPeople || hasUsers
  const hasLocalResults = filteredQuickActions.length > 0 || filteredNavItems.length > 0

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      shouldFilter={false}
      title={t('search.dialogTitle', 'Global search')}
      description={t('search.dialogDescription', 'Search across assets, people, and users.')}
    >
      <CommandInput
        placeholder={t('search.placeholder', 'Type a command or search...')}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {hasAssets && data?.assets ? (
          <CommandGroup heading={t('app.header.assets', 'Assets')}>
            {data.assets.map((asset) => (
              <CommandItem
                key={asset.id}
                value={asset.id}
                onSelect={() => runCommand(() => navigate(asset.urlPath))}
              >
                <Monitor className="mr-2 h-4 w-4 text-muted-foreground" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{asset.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{asset.subtitle}</span>
                </div>
                {asset.status ? (
                  <Badge variant={assetStatusVariant(asset.status)} className="ml-2 shrink-0 text-[10px]">
                    {t(`app.overview.status.${asset.status}`, assetStatusLabels[asset.status] ?? asset.status)}
                  </Badge>
                ) : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {hasPeople && data?.people ? (
          <CommandGroup heading={t('app.header.people', 'People')}>
            {data.people.map((person) => (
              <CommandItem
                key={person.id}
                value={person.id}
                onSelect={() => runCommand(() => navigate(person.urlPath))}
              >
                <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{person.title}</span>
                  {person.subtitle ? (
                    <span className="truncate text-xs text-muted-foreground">{person.subtitle}</span>
                  ) : null}
                </div>
                {person.status ? (
                  <Badge
                    variant={person.status === 'ACTIVE' ? 'success' : 'muted'}
                    className="ml-2 shrink-0 text-[10px]"
                  >
                    {t(`personForm.status.${person.status.toLowerCase()}`, person.status)}
                  </Badge>
                ) : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {hasUsers && data?.users ? (
          <CommandGroup heading={t('app.header.users', 'Users')}>
            {data.users.map((user) => (
              <CommandItem
                key={user.id}
                value={user.id}
                onSelect={() => runCommand(() => navigate(user.urlPath))}
              >
                <User className="mr-2 h-4 w-4 text-muted-foreground" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{user.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{user.subtitle}</span>
                </div>
                {user.status ? (
                  <Badge variant={userStatusVariant(user.status)} className="ml-2 shrink-0 text-[10px]">
                    {t(`userForm.status.${user.status.toLowerCase()}`, user.status)}
                  </Badge>
                ) : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {hasServerResults && hasLocalResults ? <CommandSeparator /> : null}

        {filteredQuickActions.length > 0 ? (
          <CommandGroup heading={t('search.quickActions', 'Quick actions')}>
            {filteredQuickActions.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                onSelect={() => runCommand(() => navigate(item.path))}
              >
                {item.icon}
                <span>{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {filteredNavItems.length > 0 ? (
          <CommandGroup heading={t('search.navigation', 'Navigation')}>
            {filteredNavItems.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                onSelect={() => runCommand(() => navigate(item.path))}
              >
                {item.icon}
                <span>{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {trimmed.length === 1 && !isFetching ? (
          <div className="py-4 text-center text-xs text-muted-foreground">
            {t('search.typeHint', 'Type at least 2 characters to search assets, people, and users...')}
          </div>
        ) : trimmed.length >= 2 && isFetching ? (
          <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {t('search.searching', 'Searching...')}
          </div>
        ) : trimmed.length >= 2 && isError ? (
          <div className="py-6 text-center text-sm text-destructive">
            {t('search.error', 'Unable to perform search right now.')}
          </div>
        ) : trimmed.length >= 2 && !hasServerResults && !hasLocalResults ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            {t('search.noResults', 'No results found.')}
          </div>
        ) : null}
      </CommandList>
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
        <span>{t('search.keyboardNavigate', '↑↓ navigate · Enter open')}</span>
        <span>{t('search.keyboardClose', 'Esc close')}</span>
      </div>
    </CommandDialog>
  )
}
