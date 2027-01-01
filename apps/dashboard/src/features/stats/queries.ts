import { queryOptions } from "@tanstack/react-query"
import type { VisitRange } from "@workspace/db/visit"

import { getStats, getWatching } from "./functions"

export type Stats = Awaited<ReturnType<typeof getStats>>

export const statsQuery = (range: VisitRange) =>
  queryOptions({
    queryKey: ["stats", range],
    queryFn: () => getStats({ data: { range } }),
  })

export const watchingQuery = queryOptions({
  queryKey: ["stats", "watching"],
  queryFn: () => getWatching(),
  refetchInterval: 30_000,
})
