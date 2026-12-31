import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { getCartProducts } from "./functions"

export const cartProductsQuery = (ids: number[]) =>
  queryOptions({
    queryKey: ["cart", ids],
    queryFn: () => getCartProducts({ data: { ids } }),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
