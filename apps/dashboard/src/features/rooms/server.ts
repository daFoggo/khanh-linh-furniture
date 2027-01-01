import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { roomSchema } from "@workspace/db/content"
import type { Room } from "@workspace/db/content"
import { db } from "@workspace/db/instance"
import { listPromotionProducts } from "@workspace/db/promotions"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import {
  createRoom,
  listRoomsAdmin,
  moveRoom,
  readRoomPhoto,
  restoreRoom,
  saveRoom,
  setRoomHidden,
} from "@workspace/db/rooms"
import type { User } from "@workspace/db/user"
import type { z } from "zod/mini"

import { tellSearchEngines } from "@/lib/index-now.server"
import type {
  roomChangeSchema,
  roomHiddenSchema,
  RoomMove,
  RoomRestore,
  RoomVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })

function throwRefusal(
  result:
    | "stale"
    | "unreadable"
    | "slug-taken"
    | "missing-photo"
    | "missing-product"
): never {
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "slug-taken") {
    throw new ApiError(409, { code: "slug-taken", fields: ["slug"] })
  }
  if (result === "missing-photo") {
    throw new ApiError(422, { code: "missing-photo", fields: ["photoId"] })
  }
  if (result === "missing-product") {
    throw new ApiError(422, { code: "missing-product", fields: ["products"] })
  }
  throw unreadable()
}

export function readRooms() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRoomsAdmin(db))
}

export function readRoomProducts() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listPromotionProducts(db))
}

export function readRoomHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "room", id))
}

export async function readOldRoom({ id, version }: RoomVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() => readRevision(db, "room", id, version))
  const old = roomSchema.safeParse(data)
  if (!old.success) throw unreadable()
  const photo = await orUnavailable(() => readRoomPhoto(db, old.data.photoId))
  return { room: old.data, photo }
}

export async function addRoom(user: User, values: Room) {
  const result = await orUnavailable(() => createRoom(db, values, user.id))
  if (typeof result !== "number") throwRefusal(result)
  tellSearchEngines("room", result)
}

async function save(
  id: number,
  run: () => Promise<
    | number
    | "stale"
    | "unreadable"
    | "unchanged"
    | "slug-taken"
    | "missing-photo"
    | "missing-product"
  >,
  isLeaving = false
): Promise<void> {
  const result = await orUnavailable(run)
  if (result === "unchanged") return
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("room", id, { isLeaving })
}

export const changeRoom = (
  user: User,
  { id, version, ...values }: z.output<typeof roomChangeSchema>
) => save(id, () => saveRoom(db, { id, version }, values, user.id))

export const hideRoom = (
  user: User,
  change: z.output<typeof roomHiddenSchema>
) => save(change.id, () => setRoomHidden(db, change, user.id), change.isHidden)

export const bringRoomBack = (user: User, change: RoomRestore) =>
  save(change.id, () => restoreRoom(db, change, user.id))

export async function changeRoomPlace({ id, direction }: RoomMove) {
  await orUnavailable(() => moveRoom(db, id, direction))
}
