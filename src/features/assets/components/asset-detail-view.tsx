import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { AssetAssignmentsSection } from '@/features/assignments/components/asset-assignments-section'
import { QrCodeViewer } from './qr-code-viewer'
import { CheckoutDialog } from '@/features/checkout/components/checkout-dialog'
import { CheckinDialog } from '@/features/checkout/components/checkin-dialog'
import { AssetTimeline } from './asset-timeline'
import { useSessionQuery } from '@/features/auth/hooks/use-session'
import { canManageAssets } from '@/features/auth/utils/permissions'
import {
  useCategoriesQuery,
  useLocationsQuery,
  useManufacturersQuery,
} from '@/features/catalog/hooks/use-catalog-lookups'
import {
  useArchiveAssetMutation,
  useUpdateAssetStatusMutation,
} from '@/features/assets/hooks/use-asset-lifecycle-actions'
import type { AssetDetail, AssetStatus } from '@/features/assets/types/asset'
import { assetStatusClassName, assetStatusLabels } from '@/features/assets/constants/labels'
import { DetailRow } from '@/components/ui/detail-row'
import { formatLocalDate, formatTimestamp } from '@/lib/format'
import { HttpError } from '@/lib/http-client'
import { cn } from '@/lib/utils'

type AssetDetailViewProps = {
  asset: AssetDetail
}

const VALID_TRANSITIONS: Record<AssetStatus, AssetStatus[]> = {
  IN_STOCK: ['IN_STOCK', 'IN_MAINTENANCE', 'RETIRED'],
  ASSIGNED: ['ASSIGNED'], // Check-in is required to transition from ASSIGNED
  IN_MAINTENANCE: ['IN_MAINTENANCE', 'IN_STOCK', 'RETIRED'],
  RETIRED: ['RETIRED'], // Terminal state
}

export function AssetDetailView({ asset }: AssetDetailViewProps) {
  const { t } = useTranslation()
  const sessionQuery = useSessionQuery()
  const canEditAssets = canManageAssets(sessionQuery.data?.user.role)
  const [draftStatus, setDraftStatus] = useState<AssetDetail['status'] | null>(null)
  const [isArchiveOpen, setIsArchiveOpen] = useState(false)
  const [isRetireConfirmOpen, setIsRetireConfirmOpen] = useState(false)
  const updateStatusMutation = useUpdateAssetStatusMutation(asset.id)
  const archiveAssetMutation = useArchiveAssetMutation(asset.id)
  const categoriesQuery = useCategoriesQuery()
  const manufacturersQuery = useManufacturersQuery()
  const locationsQuery = useLocationsQuery()

  const isArchived = Boolean(asset.archivedAt)
  const status = draftStatus ?? asset.status
  const canArchive = !isArchived && asset.status === 'RETIRED'
  const availableTransitions =
    VALID_TRANSITIONS[asset.status as AssetStatus] ?? [asset.status as AssetStatus]
  const isStatusLocked = isArchived || availableTransitions.length <= 1

  const categoryName = asset.categoryId
    ? categoriesQuery.data?.find((c) => c.id === asset.categoryId)?.name
    : undefined
  const manufacturerName = asset.manufacturerId
    ? manufacturersQuery.data?.find((m) => m.id === asset.manufacturerId)?.name
    : undefined
  const locationName = asset.currentLocationId
    ? locationsQuery.data?.find((l) => l.id === asset.currentLocationId)?.name
    : undefined

  async function handleStatusSubmit() {
    try {
      await updateStatusMutation.mutateAsync(status)
      setDraftStatus(null)
      setIsRetireConfirmOpen(false)
    } catch {
      // react-query shows error state
    }
  }

  function onSaveStatusClick() {
    if (status === 'RETIRED') {
      setIsRetireConfirmOpen(true)
      return
    }
    void handleStatusSubmit()
  }

  async function handleArchive() {
    try {
      await archiveAssetMutation.mutateAsync()
      setIsArchiveOpen(false)
    } catch {
      // react-query shows error state
    }
  }

  const statusErrorMessage =
    updateStatusMutation.error instanceof HttpError && updateStatusMutation.error.status === 400
      ? updateStatusMutation.error.message ||
        t('assetForm.errorGeneric', 'Unable to update the status with the current asset state.')
      : updateStatusMutation.isError
        ? t('assetForm.errorGeneric', 'Unable to update the status right now.')
        : undefined

  const archiveErrorMessage =
    archiveAssetMutation.error instanceof HttpError && archiveAssetMutation.error.status === 400
      ? archiveAssetMutation.error.message ||
        t('assetForm.errorGeneric', 'Unable to archive this asset in its current state.')
      : archiveAssetMutation.isError
        ? t('assetForm.errorGeneric', 'Unable to archive this asset right now.')
        : undefined

  return (
    <div className="space-y-6">
      <Card className="border-border shadow-none">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {asset.displayName || asset.assetTag}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{asset.assetTag}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEditAssets && asset.status === 'IN_STOCK' && !isArchived && (
              <CheckoutDialog assetId={asset.id} assetName={asset.displayName || asset.assetTag} />
            )}
            {canEditAssets && asset.status === 'ASSIGNED' && (
              <CheckinDialog assetId={asset.id} assetName={asset.displayName || asset.assetTag} />
            )}
            <QrCodeViewer assetId={asset.id} assetTag={asset.assetTag} />
            {canEditAssets && !isArchived && (
              <Button asChild variant="outline" size="sm">
                <Link to={`/app/assets/${asset.id}/edit`}>{t('details.actions.edit', 'Edit')}</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:gap-4">
            <div className="text-sm text-muted-foreground">{t('assetForm.labels.status', 'Status')}</div>
            <div>
              <span
                className={cn(
                  'inline-block rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.06em]',
                  assetStatusClassName(asset.status)
                )}
              >
                {t(`app.overview.status.${asset.status}`, assetStatusLabels[asset.status] ?? asset.status)}
              </span>
            </div>
          </div>
          {canEditAssets ? (
            <div className="space-y-3 rounded-md border border-border p-4">
              <div className="space-y-1">
                <h2 className="text-sm font-medium text-foreground">{t('details.sections.lifecycle', 'Lifecycle')}</h2>
                <p className="text-sm text-muted-foreground">
                  {t('assetForm.descriptionEdit', 'Update the current status or archive the asset when appropriate.')}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="grid gap-2 text-sm">
                  <span className="text-muted-foreground">{t('assetForm.labels.status', 'Status')}</span>
                  <select
                    value={status}
                    onChange={(event) =>
                      setDraftStatus(event.target.value as AssetDetail['status'])
                    }
                    disabled={isStatusLocked || updateStatusMutation.isPending}
                    className="h-9 min-w-48 rounded-md border border-input bg-transparent px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {availableTransitions.map((option) => (
                      <option key={option} value={option}>
                        {t(`app.overview.status.${option}`, assetStatusLabels[option] ?? option)}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onSaveStatusClick}
                  disabled={isStatusLocked || status === asset.status || updateStatusMutation.isPending}
                >
                  {updateStatusMutation.isPending ? t('assetForm.submittingEdit', 'Saving...') : t('assetForm.submitEdit', 'Save status')}
                </Button>
              </div>

              {!isArchived && availableTransitions.length <= 1 ? (
                <p className="text-xs text-muted-foreground">
                  {asset.status === 'ASSIGNED'
                    ? t('details.asset.statusLockedAssigned', 'Return this asset before changing its status.')
                    : t('details.asset.statusLockedRetired', 'Retired is a terminal status and cannot be changed.')}
                </p>
              ) : null}

              <AlertDialog open={isRetireConfirmOpen} onOpenChange={setIsRetireConfirmOpen}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t('details.asset.retireTitle', 'Retire this asset?')}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t(
                        'details.asset.retireDescription',
                        'Retired is a terminal status and cannot be reversed. You will be able to archive the asset afterward.'
                      )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  {statusErrorMessage ? (
                    <p className="text-sm text-destructive">{statusErrorMessage}</p>
                  ) : null}
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={updateStatusMutation.isPending}>
                      {t('details.asset.archiveCancel', 'Cancel')}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(e) => {
                        e.preventDefault()
                        void handleStatusSubmit()
                      }}
                      disabled={updateStatusMutation.isPending}
                    >
                      {t('details.asset.retireConfirm', 'Confirm retirement')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {isArchived
                    ? t('details.asset.alreadyArchived', 'This asset has already been archived.')
                    : !canArchive
                      ? t(
                          'details.asset.archiveRequiresRetired',
                          'Only retired assets can be archived. Change the status to Retired first.'
                        )
                      : t(
                          'details.asset.archiveHint',
                          'Archiving permanently hides this retired asset from active lists.'
                        )}
                </p>
                <AlertDialog open={isArchiveOpen} onOpenChange={setIsArchiveOpen}>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={!canArchive || archiveAssetMutation.isPending}
                    >
                      {archiveAssetMutation.isPending ? t('assetForm.submittingEdit', 'Archiving...') : t('details.actions.archive', 'Archive asset')}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('details.asset.archiveTitle', 'Archive this asset?')}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('details.asset.archiveDescription', 'This action is intended for retired assets. It will mark the asset as archived. Are you sure you want to proceed?')}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    {archiveErrorMessage ? (
                      <p className="text-sm text-destructive">{archiveErrorMessage}</p>
                    ) : null}
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t('details.asset.archiveCancel', 'Cancel')}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={(e) => {
                          e.preventDefault()
                          void handleArchive()
                        }}
                        disabled={archiveAssetMutation.isPending}
                      >
                        {t('details.asset.archiveConfirm', 'Archive')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {statusErrorMessage ? (
                <p className="text-sm text-destructive">{statusErrorMessage}</p>
              ) : null}
              {archiveErrorMessage ? (
                <p className="text-sm text-destructive">{archiveErrorMessage}</p>
              ) : null}
            </div>
          ) : null}
          <DetailRow label={t('assetForm.labels.category', 'Category')} value={categoryName} />
          <DetailRow label={t('assetForm.labels.manufacturer', 'Manufacturer')} value={manufacturerName} />
          <DetailRow label={t('assetForm.labels.location', 'Location')} value={locationName} />
          <DetailRow label={t('assetForm.labels.serialNumber', 'Serial number')} value={asset.serialNumber} />
          <DetailRow label={t('assetForm.labels.hostname', 'Hostname')} value={asset.hostname} />
          <DetailRow label={t('assetForm.labels.description', 'Description')} value={asset.description} />
          {asset.status === 'ASSIGNED' && asset.currentAssignedPersonName && (
            <DetailRow
              label={t('details.labels.assignedTo', 'Assigned to')}
              value={
                asset.currentAssignedPersonId ? (
                  <Link
                    to={`/app/people/${asset.currentAssignedPersonId}`}
                    className="text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    {asset.currentAssignedPersonName}
                  </Link>
                ) : (
                  asset.currentAssignedPersonName
                )
              }
            />
          )}
          {asset.purchaseDate && (
            <DetailRow label={t('details.labels.purchaseDate', 'Purchase date')} value={formatLocalDate(asset.purchaseDate)} />
          )}
          {asset.warrantyExpiryDate && (
            <DetailRow label={t('details.labels.warrantyExpiryDate', 'Warranty expiration')} value={formatLocalDate(asset.warrantyExpiryDate)} />
          )}
          <DetailRow label={t('details.labels.createdAt', 'Created at')} value={formatTimestamp(asset.createdAt)} />
          <DetailRow label={t('details.labels.updatedAt', 'Last updated')} value={formatTimestamp(asset.updatedAt)} />
          {isArchived ? <DetailRow label={t('details.badges.archived', 'Archived at')} value={formatTimestamp(asset.archivedAt)} /> : null}
        </CardContent>
      </Card>

      <AssetAssignmentsSection assetId={asset.id} />

      <Card className="border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">{t('app.timeline.title', 'Lifecycle Timeline')}</CardTitle>
          <CardDescription>
            {t('app.timeline.description', 'History of all events related to this asset')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AssetTimeline assetId={asset.id} />
        </CardContent>
      </Card>
    </div>
  )
}
