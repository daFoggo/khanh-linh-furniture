import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"
import type { SearchSchemaInput } from "@tanstack/react-router"

import { ArticlesPage } from "@/features/articles/components/articles-page"
import { articlesHead } from "@/features/articles/head"
import { articlesQuery } from "@/features/articles/queries"
import { readPage } from "@/lib/pages"

export const Route = createFileRoute("/_shop/bai-viet/")({
  validateSearch: ({ trang }: { trang?: number } & SearchSchemaInput) => ({
    trang: readPage(trang),
  }),
  search: { middlewares: [stripSearchParams({ trang: 1 })] },
  loaderDeps: ({ search: { trang } }) => ({ trang }),
  loader: async ({ context, deps: { trang } }) => {
    const { last } = await context.queryClient.query(articlesQuery(trang))
    if (trang > last)
      throw redirect({ to: ".", search: { trang: last }, replace: true })
  },
  head: ({ match }) => articlesHead(match.search.trang),
  component: Articles,
})

function Articles() {
  return <ArticlesPage page={Route.useLoaderDeps().trang} />
}
