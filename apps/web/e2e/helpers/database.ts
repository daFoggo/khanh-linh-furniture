import { tmpdir } from "node:os"
import { join } from "node:path"

import { ports } from "./ports"

export const databasePort = 5432
export const databaseHost = process.env["E2E_DATABASE_HOST"] ?? "localhost"

export const databaseAt = (
  user: string,
  database: string,
  place = `${databaseHost}:${databasePort}`
) => `postgres://${user}:development-only@${place}/${database}`

export const databaseName = `e2e_${ports.web}`
export const photoDir = join(tmpdir(), `khanh-linh-e2e-${ports.web}`)
export const photosOnDisk = {
  DATA_DIR: photoDir,
  R2_ACCOUNT_ID: "",
  R2_BUCKET: "",
  R2_ACCESS_KEY_ID: "",
  R2_SECRET_ACCESS_KEY: "",
  R2_ENDPOINT: "",
}
export const serverUrl = databaseAt("postgres", "postgres")
export const adminUrl = databaseAt("postgres", databaseName)
export const appUrl = databaseAt("khanh_linh_e2e", databaseName)

export const emptyDatabaseName = `${databaseName}_empty`
export const emptyAdminUrl = databaseAt("postgres", emptyDatabaseName)
export const emptyAppUrl = databaseAt("khanh_linh_e2e", emptyDatabaseName)

export const cutUrl = databaseAt(
  "khanh_linh_e2e",
  databaseName,
  `127.0.0.1:${ports.cutLine}`
)
