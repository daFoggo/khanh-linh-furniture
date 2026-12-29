import { queryOptions } from "@tanstack/react-query"

import { getShell } from "./functions"

export const shellQuery = queryOptions({
  queryKey: ["shell"],
  queryFn: () => getShell(),
  staleTime: 300_000,
})

export type Shell = Awaited<ReturnType<typeof getShell>>
