import {
  createFileRoute,
  type SearchSchemaInput,
  stripSearchParams,
} from "@tanstack/react-router"

import { PostsPage } from "@/features/posts/components/posts-page"
import { postsQuery } from "@/features/posts/queries"
import type { PostsSearch } from "@/features/posts/schemas"
import {
  defaultListSearch,
  normalizeListSearch,
  readListSearch,
} from "@/lib/list-search"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/posts/")({
  validateSearch: (
    search: Partial<Record<keyof PostsSearch, unknown>> & SearchSchemaInput
  ) => readListSearch(search),
  search: {
    middlewares: [stripSearchParams(defaultListSearch)],
  },
  loaderDeps: ({ search }) => normalizeListSearch(search),
  loader: async ({ context, deps }) => {
    await context.queryClient.query(postsQuery(deps))
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.posts_title() }] }),
  component: Page,
})

function Page() {
  const filter = Route.useLoaderDeps()
  return <PostsPage filter={filter} />
}
