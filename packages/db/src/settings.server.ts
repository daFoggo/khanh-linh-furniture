import type { Db } from "./client.server.ts"
import { setting } from "./schema.server.ts"
import { settingSchemas, settingsSchema } from "./settings.ts"
import type { Settings } from "./settings.ts"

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
