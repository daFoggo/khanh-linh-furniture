import {
  createFileRoute,
  type SearchSchemaInput,
  stripSearchParams,
} from "@tanstack/react-router"

import { ProductsPage } from "@/features/products/components/products-page"
import {
  productCategoriesQuery,
  productsQuery,
} from "@/features/products/queries"
import {
  defaultProductsSearch,
  type ProductsSearch,
  readProductsSearch,
} from "@/features/products/schemas"
import { normalizeListSearch } from "@/lib/list-search"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/products/")({
  validateSearch: (
    search: Partial<Record<keyof ProductsSearch, unknown>> & SearchSchemaInput
  ) => readProductsSearch(search),
  search: {
    middlewares: [stripSearchParams(defaultProductsSearch)],
  },
  loaderDeps: ({ search }) => normalizeListSearch(search),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.query(productsQuery(deps)),
      context.queryClient.query(productCategoriesQuery),
    ])
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.products_heading() }] }),
  component: Page,
})

function Page() {
  const filter = Route.useLoaderDeps()
  return <ProductsPage filter={filter} />
}
