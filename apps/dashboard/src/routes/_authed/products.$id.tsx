import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"

import { ProductFormPage } from "@/features/products/components/product-form-page"
import {
  productCategoriesQuery,
  productDetailQuery,
} from "@/features/products/queries"
import { m } from "@/paraglide/messages"

const parseId = (raw: string) => {
  if (!/^[1-9]\d*$/.test(raw)) return null
  const num = Number(raw)
  return Number.isSafeInteger(num) && num <= 2_147_483_647 ? num : null
}

export const Route = createFileRoute("/_authed/products/$id")({
  loader: async ({ context, params }) => {
    const id = parseId(params.id)
    if (id === null) throw notFound()
    try {
      await Promise.all([
        context.queryClient.query(productDetailQuery(id)),
        context.queryClient.query(productCategoriesQuery),
      ])
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound()
      throw error
    }
    return { id }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? m.products_edit_title({
              code: `KL-${String(loaderData.id).padStart(4, "0")}`,
            })
          : m.products_heading(),
      },
    ],
  }),
  component: Page,
})

function Page() {
  const { id } = Route.useLoaderData()
  const { data } = useSuspenseQuery(productDetailQuery(id))
  return <ProductFormPage key={data.id} detail={data} />
}
