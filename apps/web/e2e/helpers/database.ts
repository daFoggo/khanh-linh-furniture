import { tmpdir } from "node:os"
import { join } from "node:path"

import { ports } from "./ports"

export const databasePort = 5432
export const databaseHost = process.env["E2E_DATABASE_HOST"] ?? "localhost"

const at = (
  user: string,
  database: string,
  place = `${databaseHost}:${databasePort}`
) => `postgres://${user}:development-only@${place}/${database}`

export const databaseName = `e2e_${ports.web}`
export const photoDir = join(tmpdir(), `khanh-linh-e2e-${ports.web}`)
export const serverUrl = at("postgres", "postgres")
export const adminUrl = at("postgres", databaseName)
export const appUrl = at("khanh_linh_e2e", databaseName)

export const emptyDatabaseName = `${databaseName}_empty`
export const emptyAdminUrl = at("postgres", emptyDatabaseName)
export const emptyAppUrl = at("khanh_linh_e2e", emptyDatabaseName)

export const cutUrl = at(
  "khanh_linh_e2e",
  databaseName,
  `localhost:${ports.cutLine}`
)
