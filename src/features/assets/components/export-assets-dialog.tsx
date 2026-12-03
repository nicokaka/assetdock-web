import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Download, FileSpreadsheet, FileText, ShieldCheck, Table2 } from 'lucide-react'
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
import { getTodayLocalDate } from '@/lib/format'
import { httpClient, HttpError } from '@/lib/http-client'
import { cn } from '@/lib/utils'

type ExportFormat = 'PDF' | 'XLSX' | 'CSV'
type ExportScope = 'filtered' | 'all'

type ExportAssetsDialogProps = {
  status: string
  search: string
  categoryId: string
  locationId: string
  filteredCount?: number
  totalCount?: number
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormat
  titleKey: string
  defaultTitle: string
  descKey: string
  defaultDesc: string
  icon: typeof FileText
}> = [
  {
    id: 'PDF',
    titleKey: 'app.assets.exportModal.formats.pdfTitle',
    defaultTitle: 'Executive Report (PDF)',
    descKey: 'app.assets.exportModal.formats.pdfDesc',
    defaultDesc: 'Summary KPIs, category & location breakdown, and formatted inventory table.',
    icon: FileText,
  },
  {
    id: 'XLSX',
    titleKey: 'app.assets.exportModal.formats.xlsxTitle',
    defaultTitle: 'Excel Spreadsheet (.xlsx)',
    descKey: 'app.assets.exportModal.formats.xlsxDesc',
    defaultDesc: 'Structured workbook with readable names, frozen header, and proper encoding.',
    icon: FileSpreadsheet,
  },
  {
    id: 'CSV',
    titleKey: 'app.assets.exportModal.formats.csvTitle',
    defaultTitle: 'CSV File (.csv)',
    descKey: 'app.assets.exportModal.formats.csvDesc',
    defaultDesc: 'Lightweight delimiter-separated export compatible with Excel and BI tools.',
    icon: Table2,
  },
]

export function ExportAssetsDialog({
  status,
  search,
  categoryId,
  locationId,
  filteredCount,
  totalCount,
}: ExportAssetsDialogProps) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [format, setFormat] = useState<ExportFormat>('PDF')
  const [scope, setScope] = useState<ExportScope>('filtered')
  const [includePersonalData, setIncludePersonalData] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const hasActiveFilters =
    Boolean(search.trim()) ||
    status !== 'all' ||
    categoryId !== 'all' ||
    locationId !== 'all'

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      setScope(hasActiveFilters ? 'filtered' : 'all')
    }
  }

  async function handleExport() {
    setIsExporting(true)
    try {
      const params = new URLSearchParams()
      params.set('format', format.toLowerCase())
      params.set('includePersonalData', String(includePersonalData))
      params.set('lang', i18n.resolvedLanguage ?? i18n.language ?? 'pt-BR')

      if (hasActiveFilters && scope === 'filtered') {
        if (status !== 'all') params.set('status', status)
        if (search.trim()) params.set('search', search.trim())
        if (categoryId !== 'all') params.set('categoryId', categoryId)
        if (locationId !== 'all') params.set('locationId', locationId)
      }

      const blob = await httpClient.request<Blob>(`/assets/export?${params.toString()}`, {
        responseType: 'blob',
      })

      const dateSuffix = getTodayLocalDate()
      const isPt = (i18n.resolvedLanguage ?? i18n.language ?? '').toLowerCase().startsWith('pt')
      const baseName = format === 'PDF'
        ? (isPt ? 'relatorio-parque-ativos' : 'assets-executive-report')
        : (isPt ? 'parque-ativos' : 'assets-export')
      const ext = format.toLowerCase()

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}-${dateSuffix}.${ext}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)

      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
      toast.success(
        t('app.assets.exportModal.success', 'Export generated and logged for auditing.')
      )
      setOpen(false)
    } catch (error) {
      const message =
        error instanceof HttpError && error.message
          ? error.message
          : t('app.assets.exportError', 'Failed to export assets. Please try again.')
      toast.error(message)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Download className="mr-1.5 h-3.5 w-3.5" />
          {t('app.assets.exportModal.trigger', 'Export')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {t('app.assets.exportModal.title', 'Export Asset Inventory')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'app.assets.exportModal.description',
              'Choose the export format, scope, and LGPD privacy level.'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('app.assets.exportModal.formatLabel', 'Format')}
            </p>
            <div className="grid gap-2">
              {FORMAT_OPTIONS.map((option) => {
                const Icon = option.icon
                const selected = format === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFormat(option.id)}
                    disabled={isExporting}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 text-left transition-all',
                      selected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border bg-card hover:border-primary/40'
                    )}
                  >
                    <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', selected ? 'text-primary' : 'text-muted-foreground')} />
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-foreground">
                        {t(option.titleKey, option.defaultTitle)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t(option.descKey, option.defaultDesc)}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {hasActiveFilters ? (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t('app.assets.exportModal.scopeLabel', 'Scope')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('filtered')}
                  disabled={isExporting}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left text-xs transition-all',
                    scope === 'filtered'
                      ? 'border-primary bg-primary/5 font-medium text-foreground ring-1 ring-primary/30'
                      : 'border-border text-muted-foreground hover:border-primary/40'
                  )}
                >
                  {t('app.assets.exportModal.scopeFiltered', {
                    count: filteredCount ?? 0,
                    defaultValue: 'Current filters ({{count}})',
                  })}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  disabled={isExporting}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left text-xs transition-all',
                    scope === 'all'
                      ? 'border-primary bg-primary/5 font-medium text-foreground ring-1 ring-primary/30'
                      : 'border-border text-muted-foreground hover:border-primary/40'
                  )}
                >
                  {totalCount !== undefined
                    ? t('app.assets.exportModal.scopeAllWithCount', {
                        count: totalCount,
                        defaultValue: 'All inventory ({{count}})',
                      })
                    : t('app.assets.exportModal.scopeAll', 'All inventory')}
                </button>
              </div>
            </div>
          ) : null}

          <div className="space-y-2.5 rounded-lg border border-border/80 bg-muted/30 p-3">
            <label className="flex cursor-pointer select-none items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={includePersonalData}
                onChange={(e) => setIncludePersonalData(e.target.checked)}
                disabled={isExporting}
                className="mt-0.5 h-3.5 w-3.5 rounded border-input accent-primary"
              />
              <span className="space-y-0.5">
                <span className="block font-medium text-foreground">
                  {t(
                    'app.assets.exportModal.includePersonalData',
                    'Include assigned person name (personal data)'
                  )}
                </span>
                <span className="block text-muted-foreground">
                  {t(
                    'app.assets.exportModal.includePersonalDataHint',
                    'Keep unchecked for executive sharing to comply with LGPD data minimization.'
                  )}
                </span>
              </span>
            </label>
            <div className="flex items-center gap-1.5 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>
                {t(
                  'app.assets.exportModal.auditNotice',
                  'Every export is recorded in the Audit Logs (LGPD compliance).'
                )}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isExporting}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button type="button" onClick={() => void handleExport()} disabled={isExporting}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {isExporting
              ? t('app.assets.exporting', 'Exporting...')
              : t('app.assets.exportModal.submit', 'Generate export')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
