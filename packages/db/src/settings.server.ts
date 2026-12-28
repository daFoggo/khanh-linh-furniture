import type { Db } from "./client.server.ts"
import { setting } from "./schema.server.ts"
import { settingKeys, settingsSchema } from "./settings.ts"

export async function readSettings(db: Db) {
  const rows = await db.select().from(setting)
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]))
  return settingKeys.every((key) => key in values)
    ? settingsSchema.parse(values)
    : undefined
}
