import { queryOptions } from "@tanstack/react-query"

import { getProducts } from "./functions"
import type { ProductsInput } from "./schemas"

export const productsQuery = (input: ProductsInput) =>
  queryOptions({
    queryKey: ["products", input],
    queryFn: () => getProducts({ data: input }),
  })

export type Products = Awaited<ReturnType<typeof getProducts>>
