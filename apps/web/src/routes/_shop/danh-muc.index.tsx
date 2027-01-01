import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { CataloguePage } from "@/features/catalogue/components/catalogue-page"
import { loadProducts } from "@/features/catalogue/load-products"
import { firstPage, readListSearch } from "@/features/catalogue/address"
import { renderQuickView } from "@/features/product/components/quick-view"
import { KindStrip } from "@/features/shell/components/kinds"
import { pageHead } from "@/lib/seo"

export const Route = createFileRoute("/_shop/danh-muc/")({
  validateSearch: readListSearch,
  search: { middlewares: [stripSearchParams(firstPage)] },
  loaderDeps: ({ search: { mau, gia, xep, trang } }) => ({
    mau,
    gia,
    xep,
    trang,
  }),
  loader: ({ context, deps }) => loadProducts(context.queryClient, deps),
  head: ({ loaderData }) => pageHead(loaderData),
  component: Everything,
})

function Everything() {
  return (
    <CataloguePage search={Route.useLoaderDeps()} quickView={renderQuickView}>
      <KindStrip />
    </CataloguePage>
  )
}
