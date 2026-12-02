import { useEffect, useState } from 'react'
import { QrCode, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { httpClient } from '@/lib/http-client'

interface QrCodeViewerProps {
  assetId: string
  assetTag: string
}

export function QrCodeViewer({ assetId, assetTag }: QrCodeViewerProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)

  const fetchQrCode = async () => {
    if (qrCodeUrl) return

    setIsLoading(true)
    setHasError(false)
    try {
      const blob = await httpClient.request<Blob>(`/assets/${assetId}/qr-code`, {
        method: 'GET',
        responseType: 'blob',
      })
      const url = URL.createObjectURL(blob)
      setQrCodeUrl(url)
    } catch {
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (open) {
      void fetchQrCode()
    } else {
      setHasError(false)
      if (qrCodeUrl) {
        URL.revokeObjectURL(qrCodeUrl)
        setQrCodeUrl(null)
      }
    }
  }

  useEffect(() => {
    return () => {
      if (qrCodeUrl) {
        URL.revokeObjectURL(qrCodeUrl)
      }
    }
  }, [qrCodeUrl])

  const downloadLabel = async () => {
    setIsDownloading(true)
    try {
      const blob = await httpClient.request<Blob>(`/assets/${assetId}/label`, {
        method: 'GET',
        responseType: 'blob',
      })
      const url = URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = url
      a.download = `label-${assetTag}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      toast.error(t('app.assets.qrCode.downloadError', 'Failed to download label PDF.'))
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <QrCode className="h-4 w-4" />
          {t('app.assets.qrCode.viewButton', 'QR Code')}
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('app.assets.qrCode.title', 'Asset QR Code')}</DialogTitle>
          <DialogDescription>
            {t('app.assets.qrCode.description', 'Scan this code to quickly access the asset details.')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center space-y-4 p-6">
          <div className="rounded-lg border border-border/50 bg-white p-4 shadow-sm">
            {isLoading ? (
              <div className="flex h-48 w-48 animate-pulse items-center justify-center text-sm text-muted-foreground">
                {t('common.loading', 'Loading...')}
              </div>
            ) : !hasError && qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt={t('app.assets.qrCode.imageAlt', 'QR Code for {{tag}}', { tag: assetTag })}
                className="h-48 w-48"
              />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center text-center text-sm text-destructive">
                {t('app.assets.qrCode.loadError', 'Failed to load QR Code')}
              </div>
            )}
          </div>
          <p className="text-sm font-medium">{assetTag}</p>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            {t('common.close', 'Close')}
          </Button>
          <Button onClick={() => void downloadLabel()} disabled={isDownloading} className="gap-2">
            <Printer className="h-4 w-4" />
            {isDownloading
              ? t('app.assets.qrCode.downloadingLabel', 'Generating PDF...')
              : t('app.assets.qrCode.downloadLabel', 'Print Label (PDF)')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
