import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import { getSuggestions } from "./functions"

export const suggestionsQuery = (q: string) =>
  queryOptions({
    queryKey: ["suggestions", q],
    queryFn: () => getSuggestions({ data: { q } }),
    enabled: q !== "",
    placeholderData: keepPreviousData,
  })

export type Suggestions = Awaited<ReturnType<typeof getSuggestions>>
