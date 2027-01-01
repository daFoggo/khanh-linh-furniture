import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { StatsPage } from "@/features/stats/components/stats-page"
import { statsQuery, watchingQuery } from "@/features/stats/queries"
import { statsSearchSchema } from "@/features/stats/schemas"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/stats")({
  validateSearch: statsSearchSchema,
  search: { middlewares: [stripSearchParams(statsSearchSchema.parse({}))] },
  loaderDeps: ({ search: { range } }) => ({ range }),
  loader: async ({ context, deps, cause }) => {
    context.queryClient.query(watchingQuery).catch(() => {})
    const stats = context.queryClient.query(statsQuery(deps.range))
    if (cause === "stay") stats.catch(() => {})
    else await stats
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.stats_title() }] }),
  component: Page,
})

function Page() {
  const range = Route.useSearch({ select: (search) => search.range })
  return <StatsPage range={range} />
}
