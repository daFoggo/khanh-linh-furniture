import "@workspace/auth/instance"
import "@workspace/core/env"
import { createEnv } from "@t3-oss/env-core"
import { readPhotoStore } from "@workspace/db/env"
import { z } from "zod/mini"

export const photoStore = readPhotoStore()

const cutoutEnv = createEnv({
  server: {
    CUTOUT_URL: z.optional(z.url({ protocol: /^https?$/ })),
    CUTOUT_TOKEN: z.optional(z.string().check(z.minLength(1))),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

export const cutoutConfig = cutoutEnv.CUTOUT_URL
  ? { url: cutoutEnv.CUTOUT_URL, token: cutoutEnv.CUTOUT_TOKEN }
  : null
