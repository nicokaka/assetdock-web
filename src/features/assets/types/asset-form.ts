import { z } from 'zod'

import type { CreateAssetInput, UpdateAssetInput } from '@/features/assets/types/asset'

const optionalUuidField = z.union([z.uuid('validation.invalidOption'), z.literal('')])

export const assetFormSchema = z.object({
  assetTag: z.string().trim().min(1, 'validation.assetTagRequired'),
  displayName: z.string().trim().min(1, 'validation.displayNameRequired'),
  serialNumber: z.string().trim().optional(),
  hostname: z.string().trim().optional(),
  description: z.string().trim().optional(),
  categoryId: optionalUuidField,
  manufacturerId: optionalUuidField,
  currentLocationId: optionalUuidField,
  purchaseDate: z.string().trim().optional(),
  warrantyExpiryDate: z.string().trim().optional(),
})

export type AssetFormValues = z.infer<typeof assetFormSchema>

export function toAssetInput(values: AssetFormValues): CreateAssetInput {
  return {
    assetTag: values.assetTag,
    displayName: values.displayName,
    serialNumber: values.serialNumber || undefined,
    hostname: values.hostname || undefined,
    description: values.description || undefined,
    categoryId: values.categoryId || undefined,
    manufacturerId: values.manufacturerId || undefined,
    currentLocationId: values.currentLocationId || undefined,
    purchaseDate: values.purchaseDate || undefined,
    warrantyExpiryDate: values.warrantyExpiryDate || undefined,
  }
}

export function toUpdateAssetInput(values: AssetFormValues): UpdateAssetInput {
  return {
    assetTag: values.assetTag,
    displayName: values.displayName,
    serialNumber: values.serialNumber ?? '',
    hostname: values.hostname ?? '',
    description: values.description ?? '',
    categoryId: values.categoryId || undefined,
    manufacturerId: values.manufacturerId || undefined,
    currentLocationId: values.currentLocationId || undefined,
    purchaseDate: values.purchaseDate || undefined,
    warrantyExpiryDate: values.warrantyExpiryDate || undefined,
  }
}
