import { tmpdir } from "node:os"
import { join } from "node:path"

import { ports } from "./ports"

const at = (user: string, database: string) =>
  `postgres://${user}:development-only@localhost:5432/${database}`

export const databaseName = `e2e_${ports.web}`
export const photoDir = join(tmpdir(), `khanh-linh-e2e-${ports.web}`)
export const serverUrl = at("postgres", "postgres")
export const adminUrl = at("postgres", databaseName)
export const appUrl = at("khanh_linh_e2e", databaseName)
