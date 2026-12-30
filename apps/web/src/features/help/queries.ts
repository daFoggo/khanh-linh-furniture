import { queryOptions } from "@tanstack/react-query"

import { getHelp } from "./functions"

export const helpQuery = queryOptions({
  queryKey: ["help"],
  queryFn: () => getHelp(),
})

export type Help = Awaited<ReturnType<typeof getHelp>>
