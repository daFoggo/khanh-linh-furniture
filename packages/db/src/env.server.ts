import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  server: { DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) },
  runtimeEnv: process.env,
})
