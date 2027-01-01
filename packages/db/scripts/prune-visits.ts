import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

import { createDb } from "../src/client.server.ts"
import { pruneVisits } from "../src/visits.server.ts"

const env = createEnv({
  server: { DATABASE_ADMIN_URL: z.url({ protocol: /^postgres(ql)?$/ }) },
  runtimeEnv: process.env,
})

const db = createDb(env.DATABASE_ADMIN_URL)
await pruneVisits(db, new Date())
await db.$client.end()
process.stdout.write("old visits are gone\n")
