import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  server: {
    APP_URL: z.url({ protocol: /^https?$/ }).check(
      z.refine((value) => {
        const { protocol, hostname } = new URL(value)
        return protocol === "https:" || hostname === "localhost"
      }, "must use https, except on localhost")
    ),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
