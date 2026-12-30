import { queryOptions } from "@tanstack/react-query"

import { getProduct } from "./functions"

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: () => getProduct({ data: slug }),
  })

export type Terms = Awaited<ReturnType<typeof getProduct>>["terms"]
