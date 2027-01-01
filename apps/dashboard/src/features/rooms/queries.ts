import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { Room } from "@workspace/db/content"

import { readAgain } from "@/lib/read-again"
import {
  createRoom,
  getOldRoom,
  getRoomHistory,
  getRoomProducts,
  getRooms,
  moveRoom,
  restoreRoom,
  setRoomHidden,
  updateRoom,
} from "./functions"
import type {
  RoomChange,
  RoomHidden,
  RoomMove,
  RoomRestore,
  RoomVersion,
} from "./schemas"

export const roomsQuery = queryOptions({
  queryKey: ["rooms"],
  queryFn: () => getRooms(),
})

export const roomProductsQuery = queryOptions({
  queryKey: ["rooms", "products"],
  queryFn: () => getRoomProducts(),
})

export const roomHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["rooms", id, "history"],
    queryFn: () => getRoomHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldRoomQuery = ({ id, version }: RoomVersion) =>
  queryOptions({
    queryKey: ["rooms", id, "history", version],
    queryFn: () => getOldRoom({ data: { id, version } }),
  })

export const createRoomMutation = mutationOptions({
  mutationFn: (data: Room) => createRoom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateRoomMutation = mutationOptions({
  mutationFn: (data: RoomChange) => updateRoom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hideRoomMutation = mutationOptions({
  mutationFn: (data: RoomHidden) => setRoomHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restoreRoomMutation = mutationOptions({
  mutationFn: (data: RoomRestore) => restoreRoom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const moveRoomMutation = mutationOptions({
  mutationFn: (data: RoomMove) => moveRoom({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
