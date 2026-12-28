import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

import { createAppRole, migrateDb } from "../src/migrate.server.ts"

const postgres = z.url({ protocol: /^postgres(ql)?$/ })
const env = createEnv({
  server: { DATABASE_ADMIN_URL: postgres, DATABASE_URL: postgres },
  runtimeEnv: process.env,
})

await createAppRole(env.DATABASE_ADMIN_URL, env.DATABASE_URL)
await migrateDb(env.DATABASE_ADMIN_URL, env.DATABASE_URL)
process.stdout.write("database is up to date\n")
