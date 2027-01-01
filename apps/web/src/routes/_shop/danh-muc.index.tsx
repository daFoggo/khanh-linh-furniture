import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { CataloguePage } from "@/features/catalogue/components/catalogue-page"
import { loadProducts } from "@/features/catalogue/load-products"
import { firstPage, readListSearch } from "@/features/catalogue/address"
import { catalogueHead } from "@/features/catalogue/titles"
import { renderQuickView } from "@/features/product/components/quick-view"
import { KindStrip } from "@/features/shell/components/kinds"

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
  head: ({ match, loaderData }) =>
    catalogueHead({ trang: match.search.trang, found: loaderData }),
  component: Everything,
})

function Everything() {
  return (
    <CataloguePage search={Route.useLoaderDeps()} quickView={renderQuickView}>
      <KindStrip />
    </CataloguePage>
  )
}
