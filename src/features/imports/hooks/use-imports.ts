import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { getImportJob } from '@/features/imports/api/get-import-job'
import { importAssetsCsv } from '@/features/imports/api/import-assets-csv'

export function useImportAssetsCsvMutation() {
  const queryClient = useQueryClient()
  const { t } = useTranslation()

  return useMutation({
    mutationFn: (file: File) => importAssetsCsv(file),
    onSuccess: (job) => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] })
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] })

      if (job.status === 'FAILED') {
        toast.error(
          t('toast.import.failed', 'Import failed. Review the error details below.')
        )
      } else if (job.status === 'COMPLETED_WITH_ERRORS') {
        toast.warning(
          t('toast.import.completedWithErrors', 'Import completed with {{count}} errors.', {
            count: job.errorCount,
          })
        )
      } else {
        toast.success(t('toast.import.uploadSuccess', 'Import completed successfully.'))
      }
    },
    onError: () => {
      toast.error(
        t(
          'toast.import.uploadError',
          'Failed to upload file. Check the file format and try again.'
        )
      )
    },
  })
}

export function useImportJobQuery(jobId: string | null) {
  return useQuery({
    queryKey: ['import-job', jobId],
    queryFn: () => getImportJob(jobId!),
    enabled: !!jobId,
  })
}
