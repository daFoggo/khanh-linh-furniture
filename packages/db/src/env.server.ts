import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  server: { DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) },
  runtimeEnv: process.env,
})

export const readDataDir = () =>
  createEnv({
    server: { DATA_DIR: z.string().check(z.minLength(1)) },
    runtimeEnv: process.env,
    emptyStringAsUndefined: true,
  }).DATA_DIR
