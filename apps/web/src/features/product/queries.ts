import { queryOptions } from "@tanstack/react-query"

import { getProduct } from "./functions"

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: () => getProduct({ data: slug }),
  })

type Page = Awaited<ReturnType<typeof getProduct>>
export type Terms = Page["terms"]
export type PageProduct = Page["product"]
