import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import { readSettings } from "@workspace/db/settings-reader"

export async function readShopSettings() {
  const { settings, unusable } = await readSettings(db)
  if (settings) return settings
  throw new ApiError(503, {
    code: "not-open",
    cause: new Error(`Settings missing or not valid: ${unusable.join(", ")}`),
  })
}
