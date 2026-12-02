export function formatTimestamp(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  return new Date(value).toLocaleString()
}

export function formatLocalDate(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (match) {
    const [, year, month, day] = match
    return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString()
  }
  return new Date(value).toLocaleDateString()
}

export function getLookupStateMessage(
  isPending: boolean,
  isError: boolean,
  emptyLabel: string,
  t?: (key: string, fallback: string) => string,
) {
  if (isPending) {
    return t ? t('common.loading', 'Loading...') : 'Loading...'
  }

  if (isError) {
    return t ? t('common.unavailable', 'Unavailable') : 'Unavailable'
  }

  return emptyLabel
}

export function getTodayLocalDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
