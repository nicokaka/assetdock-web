import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Monitor, User, Loader2 } from 'lucide-react'

import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useGlobalSearch } from '@/features/search/hooks/use-search'
import { useDebounce } from '@/hooks/use-debounce'

export function CommandPalette() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 300)
  const trimmed = debouncedQuery.trim()
  const navigate = useNavigate()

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

  const hasAssets = Boolean(data?.assets && data.assets.length > 0)
  const hasUsers = Boolean(data?.users && data.users.length > 0)
  const hasResults = hasAssets || hasUsers

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      shouldFilter={false}
      title={t('search.dialogTitle', 'Global search')}
      description={t('search.dialogDescription', 'Search across assets and users.')}
    >
      <CommandInput
        placeholder={t('search.placeholder', 'Type a command or search...')}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {trimmed.length < 2 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            {t('search.typeHint', 'Type at least 2 characters to search assets and users...')}
          </div>
        ) : isFetching ? (
          <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {t('search.searching', 'Searching...')}
          </div>
        ) : isError ? (
          <div className="py-6 text-center text-sm text-destructive">
            {t('search.error', 'Unable to perform search right now.')}
          </div>
        ) : !hasResults ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            {t('search.noResults', 'No results found.')}
          </div>
        ) : null}

        {hasAssets && data?.assets ? (
          <CommandGroup heading={t('app.header.assets', 'Assets')}>
            {data.assets.map((asset) => (
              <CommandItem
                key={asset.id}
                value={asset.id}
                onSelect={() => runCommand(() => navigate(asset.urlPath))}
              >
                <Monitor className="mr-2 h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{asset.title}</span>
                  <span className="text-xs text-muted-foreground">{asset.subtitle}</span>
                </div>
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
                <div className="flex flex-col">
                  <span>{user.title}</span>
                  <span className="text-xs text-muted-foreground">{user.subtitle}</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  )
}
