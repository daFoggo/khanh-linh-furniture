import { createFileRoute, stripSearchParams } from "@tanstack/react-router"

import { CataloguePage } from "@/features/catalogue/components/catalogue-page"
import { loadProducts } from "@/features/catalogue/load-products"
import { firstPage, readListSearch } from "@/features/catalogue/address"
import { catalogueHead } from "@/features/catalogue/titles"
import { renderQuickView } from "@/features/product/components/quick-view"
import { KindStrip } from "@/features/shell/components/kinds"

export const Route = createFileRoute("/_shop/danh-muc/$loai")({
  validateSearch: readListSearch,
  search: { middlewares: [stripSearchParams(firstPage)] },
  loaderDeps: ({ search: { mau, gia, xep, trang } }) => ({
    mau,
    gia,
    xep,
    trang,
  }),
  loader: ({ context, deps, params: { loai } }) =>
    loadProducts(context.queryClient, { loai, ...deps }),
  head: ({ match, params: { loai }, loaderData }) =>
    catalogueHead({ loai, trang: match.search.trang, found: loaderData }),
  component: Kind,
})

function Kind() {
  const { loai } = Route.useParams()
  return (
    <CataloguePage
      loai={loai}
      search={Route.useLoaderDeps()}
      quickView={renderQuickView}
    >
      <KindStrip />
    </CataloguePage>
  )
}
