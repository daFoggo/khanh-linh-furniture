import { createFileRoute } from "@tanstack/react-router"

import { ProductFormPage } from "@/features/products/components/product-form-page"
import { productCategoriesQuery } from "@/features/products/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/products/new")({
  loader: async ({ context }) => {
    await context.queryClient.query(productCategoriesQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.products_new_title() }] }),
  component: () => <ProductFormPage />,
})
