import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { ProductPage } from "@/features/product/components/product-page"
import { productQuery } from "@/features/product/queries"
import { productSearch } from "@/features/product/schemas"
import { shellQuery } from "@/features/shell/queries"
import { everything, kind } from "@/lib/addresses"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/san-pham/$mon")({
  validateSearch: productSearch,
  loader: async ({ context: { queryClient }, params }) =>
    (await queryClient.query(productQuery(params.mon))).page,
  head: ({ loaderData }) => (loaderData ? publicPage(loaderData) : {}),
  component: Product,
})

const kindNamedOther = "khac"

function Product() {
  const { mon } = Route.useParams()
  const { mau, co } = Route.useSearch()
  const { data } = useSuspenseQuery(productQuery(mon))
  const { data: shell } = useSuspenseQuery(shellQuery)
  const { product, terms } = data
  const own = shell.kinds.find(({ slug }) => slug === product.category.slug)
  return (
    <ProductPage
      key={product.id}
      product={product}
      terms={terms}
      asked={{ colour: mau, size: co }}
      policy={shell.policy}
      zalo={shell.seller.zalo}
      showrooms={data.showrooms}
      kind={
        own
          ? {
              name: own.name,
              others:
                own.slug === kindNamedOther
                  ? m.product_related()
                  : m.product_others({ kind: own.name }),
              all: m.product_all_of_kind({
                count: product.kindTotal,
                kind: own.name.toLowerCase(),
              }),
              link: kind(own.slug),
            }
          : {
              name: m.product_all(),
              others: m.product_related(),
              all: m.product_all(),
              link: everything,
            }
      }
    />
  )
}
