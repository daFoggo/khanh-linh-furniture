import { eq } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import {
  listRevisions,
  readRevision,
  saveWithHistory,
} from "./history.server.ts"
import { setting } from "./schema.server.ts"
import {
  settingKeys,
  settingSchemas,
  settingsSchema,
  type SettingKey,
  type Settings,
} from "./settings.ts"

type Read =
  | { settings: Settings; unusable?: never }
  | { settings?: never; unusable: string[] }

export async function readSettings(db: Db): Promise<Read> {
  const rows = await db.select().from(setting)
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]))
  const { data: settings } = settingsSchema.safeParse(values)
  if (settings) return { settings }
  return {
    unusable: Object.entries(settingSchemas).flatMap(([key, schema]) =>
      schema.safeParse(values[key]).success ? [] : [key]
    ),
  }
}

export type AdminSettings = {
  [K in SettingKey]: { id: number; version: number; value: Settings[K] }
}

type ReadAdmin =
  | { settings: AdminSettings; unusable?: never }
  | { settings?: never; unusable: SettingKey[] }

export async function listSettingsAdmin(db: Db): Promise<ReadAdmin> {
  const rows = await db.select().from(setting)
  const byKey = new Map(rows.map((row) => [row.key, row]))
  const unusable = settingKeys.filter((key) => {
    const row = byKey.get(key)
    return !row || !settingSchemas[key].safeParse(row.value).success
  })
  if (unusable.length > 0) return { unusable }
  const policyRow = byKey.get("policy")
  const sellerRow = byKey.get("seller")
  const legalRow = byKey.get("legal")
  if (!policyRow || !sellerRow || !legalRow) {
    return { unusable: [...settingKeys] }
  }
  return {
    settings: {
      policy: {
        id: policyRow.id,
        version: policyRow.version,
        value: settingSchemas.policy.parse(policyRow.value),
      },
      seller: {
        id: sellerRow.id,
        version: sellerRow.version,
        value: settingSchemas.seller.parse(sellerRow.value),
      },
      legal: {
        id: legalRow.id,
        version: legalRow.version,
        value: settingSchemas.legal.parse(legalRow.value),
      },
    },
  }
}

async function settingIdOf(db: Db, key: SettingKey) {
  const [row] = await db
    .select({ id: setting.id })
    .from(setting)
    .where(eq(setting.key, key))
  return row?.id
}

const parseByKey = (key: SettingKey, data: unknown) => {
  if (key === "policy") return settingSchemas.policy.safeParse(data)
  if (key === "seller") return settingSchemas.seller.safeParse(data)
  return settingSchemas.legal.safeParse(data)
}

export async function readSettingHistory(db: Db, key: SettingKey) {
  const id = await settingIdOf(db, key)
  if (id === undefined) return undefined
  return listRevisions(db, "setting", id)
}

export async function readOldSetting(
  db: Db,
  key: SettingKey,
  version: number
): Promise<Settings[SettingKey] | undefined> {
  const id = await settingIdOf(db, key)
  if (id === undefined) return undefined
  const data = await readRevision(db, "setting", id, version)
  const parsed = parseByKey(key, data)
  if (!parsed.success) return undefined
  return parsed.data
}

async function writeSetting(
  db: Db,
  {
    key,
    version,
    userId,
    action,
  }: {
    key: SettingKey
    version: number
    userId: number | null
    action: "saved" | "restored"
  },
  value: unknown
) {
  const id = await settingIdOf(db, key)
  if (id === undefined) return "unreadable" as const
  const parsed = parseByKey(key, value)
  if (!parsed.success) throw parsed.error
  return saveWithHistory(
    db,
    { entity: "setting", id, version, userId, action },
    async (tx) => {
      await tx
        .update(setting)
        .set({ value: parsed.data })
        .where(eq(setting.id, id))
      return { data: parsed.data }
    }
  )
}

export const saveSetting = <K extends SettingKey>(
  db: Db,
  target: { key: K; version: number },
  value: Settings[K],
  userId: number | null
) => writeSetting(db, { ...target, userId, action: "saved" }, value)

export async function restoreSetting(
  db: Db,
  { key, version, from }: { key: SettingKey; version: number; from: number },
  userId: number | null
) {
  const id = await settingIdOf(db, key)
  if (id === undefined) return "unreadable" as const
  const parsed = parseByKey(key, await readRevision(db, "setting", id, from))
  if (!parsed.success) return "unreadable" as const
  return writeSetting(
    db,
    { key, version, userId, action: "restored" },
    parsed.data
  )
}
