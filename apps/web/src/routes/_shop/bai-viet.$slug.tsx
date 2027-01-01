import { createFileRoute } from "@tanstack/react-router"

import { ArticlePage } from "@/features/articles/components/article-page"
import { articleQuery } from "@/features/articles/queries"
import { renderQuickView } from "@/features/product/components/quick-view"
import { publicPage } from "@/lib/seo"

export const Route = createFileRoute("/_shop/bai-viet/$slug")({
  loader: async ({ context, params }) =>
    (await context.queryClient.query(articleQuery(params.slug))).page,
  head: ({ loaderData }) => (loaderData ? publicPage(loaderData) : {}),
  component: Article,
})

function Article() {
  return (
    <ArticlePage slug={Route.useParams().slug} quickView={renderQuickView} />
  )
}
