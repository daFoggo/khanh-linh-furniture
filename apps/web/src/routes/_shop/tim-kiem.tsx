import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { SearchPage } from "@/features/catalogue/components/search-page"
import { loadProducts } from "@/features/catalogue/load-products"
import { noWords, readSearchPage } from "@/features/catalogue/address"
import { renderQuickView } from "@/features/product/components/quick-view"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/tim-kiem")({
  validateSearch: readSearchPage,
  search: { middlewares: [stripSearchParams(noWords)] },
  loaderDeps: ({ search: { q, mau, gia, xep, trang } }) => ({
    q,
    mau,
    gia,
    xep,
    trang,
  }),
  loader: async ({ context, deps }) => {
    await loadProducts(context.queryClient, deps)
  },
  head: ({ match }) => {
    const words = String(match.search.q).trim()
    return {
      meta: [{ title: words ? m.search_for({ words }) : m.search_title() }],
    }
  },
  component: Search,
})

function Search() {
  return (
    <SearchPage search={Route.useLoaderDeps()} quickView={renderQuickView} />
  )
}
