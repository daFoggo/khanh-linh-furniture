import { queryOptions } from "@tanstack/react-query"

import { getRoom } from "./functions"

export const roomQuery = (slug?: string) =>
  queryOptions({
    queryKey: ["room", slug ?? null],
    queryFn: () => getRoom({ data: { slug } }),
  })

export type RoomPageData = Awaited<ReturnType<typeof getRoom>>
export type Room = NonNullable<RoomPageData["room"]>
