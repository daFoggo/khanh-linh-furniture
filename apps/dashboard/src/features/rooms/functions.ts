import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"
import { roomSchema } from "@workspace/db/content"

import {
  roomChangeSchema,
  roomHiddenSchema,
  roomIdSchema,
  roomMoveSchema,
  roomRestoreSchema,
  roomVersionSchema,
} from "./schemas"
import {
  addRoom,
  bringRoomBack,
  changeRoom,
  changeRoomPlace,
  hideRoom,
  readOldRoom,
  readRoomHistory,
  readRoomProducts,
  readRooms,
} from "./server"

export const getRooms = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readRooms())

export const getRoomProducts = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readRoomProducts())

export const getRoomHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(roomIdSchema)
  .handler(({ data }) => readRoomHistory(data.id))

export const getOldRoom = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(roomVersionSchema)
  .handler(({ data }) => readOldRoom(data))

export const createRoom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(roomSchema)
  .handler(({ context, data }) => addRoom(context.user, data))

export const updateRoom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(roomChangeSchema)
  .handler(({ context, data }) => changeRoom(context.user, data))

export const setRoomHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(roomHiddenSchema)
  .handler(({ context, data }) => hideRoom(context.user, data))

export const restoreRoom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(roomRestoreSchema)
  .handler(({ context, data }) => bringRoomBack(context.user, data))

export const moveRoom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(roomMoveSchema)
  .handler(({ data }) => changeRoomPlace(data))
