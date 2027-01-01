import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

import { localPhotoStore, r2PhotoStore } from "./photo-store.server.ts"

export const env = createEnv({
  server: { DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }) },
  runtimeEnv: process.env,
})

const isSafeAddress = (value: string) => {
  const url = URL.parse(value)
  return (
    url?.protocol === "https:" ||
    (url?.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname))
  )
}

const plain = z.string().check(z.regex(/^[\w-]+$/))
const r2 = {
  R2_ACCOUNT_ID: plain,
  R2_BUCKET: plain,
  R2_ACCESS_KEY_ID: plain,
  R2_SECRET_ACCESS_KEY: z.string().check(z.minLength(1)),
  R2_ENDPOINT: z.optional(z.string().check(z.refine(isSafeAddress))),
}

export function readPhotoStore() {
  const source = { runtimeEnv: process.env, emptyStringAsUndefined: true }
  if (!Object.keys(r2).some((name) => process.env[name])) {
    const { DATA_DIR } = createEnv({
      server: { DATA_DIR: z.string().check(z.minLength(1)) },
      ...source,
    })
    return localPhotoStore(DATA_DIR)
  }
  const values = createEnv({ server: r2, ...source })
  return r2PhotoStore({
    accountId: values.R2_ACCOUNT_ID,
    bucket: values.R2_BUCKET,
    accessKeyId: values.R2_ACCESS_KEY_ID,
    secretAccessKey: values.R2_SECRET_ACCESS_KEY,
    endpoint: values.R2_ENDPOINT,
  })
}
