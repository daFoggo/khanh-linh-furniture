import { queryOptions } from "@tanstack/react-query"

import { getHome } from "./functions"

export const homeQuery = queryOptions({
  queryKey: ["home"],
  queryFn: () => getHome(),
})

export type Home = Awaited<ReturnType<typeof getHome>>
