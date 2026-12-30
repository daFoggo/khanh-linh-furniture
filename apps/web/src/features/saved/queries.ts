import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { markShown } from "@/lib/saved"
import { getSavedProducts } from "./functions"

export const savedProductsQuery = (ids: number[]) =>
  queryOptions({
    queryKey: ["saved", ids],
    queryFn: async () => {
      const saved = await getSavedProducts({ data: { ids } })
      markShown(
        ids,
        saved.products.map(({ id }) => id)
      )
      return saved
    },
    staleTime: 0,
    placeholderData: keepPreviousData,
  })

export type SavedProducts = Awaited<ReturnType<typeof getSavedProducts>>
