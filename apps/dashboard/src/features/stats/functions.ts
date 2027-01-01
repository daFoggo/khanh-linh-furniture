import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"

import { statsSearchSchema } from "./schemas"
import { readStats, readWatching } from "./server"

export const getStats = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(statsSearchSchema)
  .handler(({ data }) => readStats(data.range))

export const getWatching = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readWatching())
