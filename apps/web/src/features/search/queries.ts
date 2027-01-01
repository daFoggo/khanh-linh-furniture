import { keepPreviousData, queryOptions } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"

import { getSuggestions } from "./functions"

const typingPause = 250

export const suggestionsQuery = (q: string) =>
  queryOptions({
    queryKey: ["suggestions", q],
    queryFn: async ({ signal }) => {
      // oxlint-disable-next-line no-restricted-globals -- a wait for the visitor's next key, not for an order of events: docs/sdlc/2027-01-01-ganh-tai/spec.md
      await new Promise((done) => setTimeout(done, typingPause))
      signal.throwIfAborted()
      return getSuggestions({ data: { q } })
    },
    enabled: q !== "",
    placeholderData: keepPreviousData,
  })

export const cancelSuggestions = (client: QueryClient) =>
  client.cancelQueries({ queryKey: ["suggestions"] })

export type Suggestions = Awaited<ReturnType<typeof getSuggestions>>
