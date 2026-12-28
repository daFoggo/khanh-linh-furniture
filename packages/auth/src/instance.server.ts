import { env as core } from "@workspace/core/env"
import { db } from "@workspace/db/instance"

import { createAuth } from "./auth.server"
import { env } from "./env.server"

export const auth = createAuth({
  db,
  appUrl: core.APP_URL,
  clientIpHeader: env.CLIENT_IP_HEADER,
})
