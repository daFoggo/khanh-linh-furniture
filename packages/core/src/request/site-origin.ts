import { createIsomorphicFn } from "@tanstack/react-start"

import { env } from "../env.server"

export const siteOrigin = createIsomorphicFn()
  .server(() => new URL(env.APP_URL).origin)
  .client(() => window.location.origin)
