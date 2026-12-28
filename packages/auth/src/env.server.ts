import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  server: {
    CLIENT_IP_HEADER: z.optional(
      z.string().check(
        z.refine((name) => name.trim().toLowerCase() !== "x-forwarded-for", {
          error:
            "Use a single-address header set by the proxy (such as CF-Connecting-IP or X-Real-IP), not X-Forwarded-For",
        })
      )
    ),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
