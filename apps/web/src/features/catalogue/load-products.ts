import type { QueryClient } from "@tanstack/react-query"
import { redirect } from "@tanstack/react-router"
import { pageSize } from "@workspace/db/shop"

import { lastPage } from "@/lib/pages"
import { productsQuery } from "./queries"
import type { ProductsInput } from "./schemas"

export async function loadProducts(
  queryClient: QueryClient,
  input: ProductsInput
) {
  const { total, kindName, sharePath } = await queryClient.query(
    productsQuery(input)
  )
  const last = lastPage(total, pageSize)
  if (input.trang > last)
    throw redirect({
      to: ".",
      search: (search) => ({ ...search, trang: last }),
      replace: true,
    })
  return { total, kindName, sharePath }
}
