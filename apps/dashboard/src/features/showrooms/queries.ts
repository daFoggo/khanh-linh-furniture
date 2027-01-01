import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { Showroom } from "@workspace/db/content"

import { readAgain } from "@/lib/read-again"
import {
  createShowroom,
  getOldShowroom,
  getShowroomHistory,
  getShowrooms,
  moveShowroom,
  restoreShowroom,
  setShowroomHidden,
  updateShowroom,
} from "./functions"
import type {
  ShowroomChange,
  ShowroomHidden,
  ShowroomMove,
  ShowroomRestore,
  ShowroomVersion,
} from "./schemas"

export const showroomsQuery = queryOptions({
  queryKey: ["showrooms"],
  queryFn: () => getShowrooms(),
})

export const showroomHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["showrooms", id, "history"],
    queryFn: () => getShowroomHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldShowroomQuery = ({ id, version }: ShowroomVersion) =>
  queryOptions({
    queryKey: ["showrooms", id, "history", version],
    queryFn: () => getOldShowroom({ data: { id, version } }),
  })

export const createShowroomMutation = mutationOptions({
  mutationFn: (data: Showroom) => createShowroom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateShowroomMutation = mutationOptions({
  mutationFn: (data: ShowroomChange) => updateShowroom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hideShowroomMutation = mutationOptions({
  mutationFn: (data: ShowroomHidden) => setShowroomHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restoreShowroomMutation = mutationOptions({
  mutationFn: (data: ShowroomRestore) => restoreShowroom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const moveShowroomMutation = mutationOptions({
  mutationFn: (data: ShowroomMove) => moveShowroom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
