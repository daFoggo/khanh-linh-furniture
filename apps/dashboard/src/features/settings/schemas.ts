import { settingKeySchema, settingSchemas } from "@workspace/db/settings"
import type { SettingKey, Settings } from "@workspace/db/settings"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const settingVersionSchema = z.object({
  key: settingKeySchema,
  version: id,
})

export const settingRestoreSchema = z.extend(settingVersionSchema, {
  from: id,
})

export const policyChangeSchema = z.object({
  version: id,
  value: settingSchemas.policy,
})

export const sellerChangeSchema = z.object({
  version: id,
  value: settingSchemas.seller,
})

export const legalChangeSchema = z.object({
  version: id,
  value: settingSchemas.legal,
})

export type SettingVersion = z.infer<typeof settingVersionSchema>
export type SettingRestore = z.input<typeof settingRestoreSchema>
export type PolicyChange = z.input<typeof policyChangeSchema>
export type SellerChange = z.input<typeof sellerChangeSchema>
export type LegalChange = z.input<typeof legalChangeSchema>
export type { SettingKey, Settings }
