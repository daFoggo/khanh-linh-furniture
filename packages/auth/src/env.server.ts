import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  server: { CLIENT_IP_HEADER: z.optional(z.string()) },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
