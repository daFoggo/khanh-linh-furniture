import { tmpdir } from "node:os"
import { join } from "node:path"

import { ports } from "./ports"

export const databasePort = 5432

const at = (user: string, database: string) =>
  `postgres://${user}:development-only@localhost:${databasePort}/${database}`

export const databaseName = `e2e_${ports.web}`
export const photoDir = join(tmpdir(), `khanh-linh-e2e-${ports.web}`)
export const serverUrl = at("postgres", "postgres")
export const adminUrl = at("postgres", databaseName)
export const appUrl = at("khanh_linh_e2e", databaseName)

export const emptyDatabaseName = `${databaseName}_empty`
export const emptyAdminUrl = at("postgres", emptyDatabaseName)
export const emptyAppUrl = at("khanh_linh_e2e", emptyDatabaseName)

export const cutUrl = appUrl.replace(`:${databasePort}/`, `:${ports.cutLine}/`)
